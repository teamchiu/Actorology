import { expect, test, type Page } from '@playwright/test';
import { deleteApp, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

// Dedicated local runner: this file is not a Vitest placeholder.
const projectId = 'demo-actorology-step2f';
async function fill(page: Page, support: boolean) {
  await expect(page.getByRole('heading', { name: '수면', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '8시간', exact: true }).click();
  await page.getByRole('button', { name: '4', exact: true }).click();
  await page.getByRole('button', { name: '다음', exact: true }).click();
  for (const field of ['fatigue_current', 'physical_discomfort_current', 'shooting_related_burden', 'global_condition_anchor']) {
    const group = page.locator(`fieldset`).filter({ has: page.locator(`button[aria-pressed]`) });
    const index = ['fatigue_current', 'physical_discomfort_current', 'shooting_related_burden', 'global_condition_anchor'].indexOf(field);
    await group.nth(index).getByRole('button', { name: '3', exact: true }).click();
  }
  await page.getByRole('button', { name: '다음', exact: true }).click();
  await page.getByRole('button', { name: support ? '예' : '아니요', exact: true }).click();
  if (support) await page.getByRole('textbox').fill('SYNTHETIC_SUPPORT_MARKER');
  await page.getByRole('button', { name: '다음', exact: true }).click();
  const review = page.getByRole('checkbox');
  if (await review.count()) await review.check();
}

if (process.env.VITEST) {
  (globalThis as unknown as { test: { skip: (name: string, fn: () => void) => void } }).test.skip(
    'Morning browser E2E requires its dedicated REAL_EMULATOR Playwright runner', () => undefined);
} else for (const scenario of ['online-support', 'offline-sync'] as const) {
  test(`REAL_EMULATOR ${scenario}: verified identity, encrypted partial restore and authoritative record`, async ({ browser }) => {
    if (process.env.GCLOUD_PROJECT !== projectId || process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:18080' ||
        process.env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:19099') throw new Error('LOCAL_DEMO_ONLY');
    const run = `${Date.now()}-${scenario}`, uid = `synthetic-morning-${run}`, productionId = `synthetic-production-${run}`;
    const app = initializeApp({ projectId }, run), db = getFirestore(app);
    const email = `${uid}@actorology.invalid`, password = 'Synthetic-Morning-Only!';
    const directory = await mkdtemp(path.join(tmpdir(), 'actorology-morning-browser-'));
    const launch = () => browser.browserType().launchPersistentContext(directory, { channel: 'msedge', headless: true,
      baseURL: 'http://127.0.0.1:5173', locale: 'ko-KR', viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    let context = await launch(), page = await context.newPage();
    const statuses: number[] = [];
    const observe = () => page.on('response', response => { if (response.url().endsWith('/me/daily-check') && response.request().method() === 'POST') statuses.push(response.status()); });
    observe();
    try {
      await getAuth(app).createUser({ uid, email, password });
      await db.doc(`users/${uid}`).set({ id: uid, displayName: 'Synthetic Actor', email, role: 'actor', requestedRole: 'actor',
        status: 'approved', activeProductionId: productionId, productionIds: [productionId], consentVersion: 'v1',
        consentAcceptedAt: new Date().toISOString(), privacySettings: { shareDetailedPain: false, shareCoachingMessage: false } });
      await db.doc(`users/${uid}/consents/v1`).set({ id: 'v1', userId: uid, projectId: productionId,
        consentType: 'daily_check_privacy', consentVersion: 'v1', accepted: true, acceptedAt: new Date().toISOString() });
      await db.doc(`productions/${productionId}`).set({ title: 'Synthetic Morning', status: 'active' });
      await page.goto('/');
      await page.getByRole('button', { name: '본인 확인', exact: true }).click();
      await page.locator('input[type=email]').fill(email); await page.locator('input[type=password]').fill(password);
      await page.getByRole('button', { name: '본인 확인', exact: true }).click();
      await expect(page).toHaveURL(/\/me\/today/);
      await page.goto('/me/checkin');
      await fill(page, scenario === 'online-support');
      await page.evaluate(async () => { const { useMorningDraftStore } = await import('/src/stores/useMorningDraftStore.ts'); await useMorningDraftStore.getState().flush(); });
      await page.reload();
      await expect(page.getByRole('heading', { name: '마지막 확인', exact: true })).toBeVisible();
      await expect(page.getByText('기기에 보관한 답변을 불러왔어요. 내용을 확인한 뒤 이어가세요.')).toBeVisible();
      await context.close(); context = await launch(); page = await context.newPage(); observe();
      await page.goto('/me/checkin');
      await expect(page.getByRole('heading', { name: '마지막 확인', exact: true })).toBeVisible();
      await expect(page.getByText('기기에 보관한 답변을 불러왔어요. 내용을 확인한 뒤 이어가세요.')).toBeVisible();
      if (scenario === 'offline-sync') {
        // Diagnostic boundary, NOT an offline-reload PASS: Vite dev has no
        // installed release app shell. Never fake offline assets or auth authority.
        await context.setOffline(true);
        let coldStartFailed = false;
        try { await page.reload(); } catch { coldStartFailed = true; }
        expect(coldStartFailed).toBe(true);
        test.info().annotations.push({ type: 'LIMITATION', description: 'DEV_OFFLINE_COLD_START_BLOCKED; persisted ciphertext survives; release PWA/auth restore not accepted' });
        await context.setOffline(false); await page.goto('/me/checkin');
        await expect(page.getByRole('heading', { name: '마지막 확인', exact: true })).toBeVisible();
      }
      const encrypted = await page.evaluate(async () => {
        const read = indexedDB.open('actorology-morning-partials');
        const db = await new Promise<IDBDatabase>((resolve, reject) => { read.onsuccess = () => resolve(read.result); read.onerror = () => reject(read.error); });
        const tx = db.transaction('drafts'), req = tx.objectStore('drafts').getAll();
        const rows = await new Promise<Array<Record<string, unknown>>>(resolve => { req.onsuccess = () => resolve(req.result); }); db.close();
        return { count: rows.length, cipher: rows[0]?.ciphertext instanceof ArrayBuffer,
          exposed: Object.keys(rows[0] ?? {}).some(key => /answers|note|step|localUxDate/.test(key)),
          plaintext: Object.values(localStorage).concat(Object.values(sessionStorage)).some(value => String(value).includes('SYNTHETIC_SUPPORT_MARKER')) };
      });
      expect(encrypted).toEqual({ count: 1, cipher: true, exposed: false, plaintext: false });
      for (const width of [360, 390, 393, 430]) {
        await page.setViewportSize({ width, height: 844 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      }
      await page.setViewportSize({ width: 390, height: 844 });
      await page.screenshot({ path: test.info().outputPath(`${scenario}-review-390.png`), fullPage: true });
      if (scenario === 'offline-sync') await context.setOffline(true);
      const review = page.getByRole('checkbox'); if (await review.count()) await review.check();
      await page.getByRole('button', { name: '오늘 체크 완료하기', exact: true }).click();
      if (scenario === 'offline-sync') {
        await expect(page.getByRole('heading', { name: '기기에 안전하게 저장했습니다' })).toBeVisible();
        expect((await db.collection('checkins').where('userId', '==', uid).get()).size).toBe(0);
        await context.setOffline(false);
        await page.evaluate(async () => { const { useOfflineQueueStore } = await import('/src/stores/useOfflineQueueStore.ts'); await useOfflineQueueStore.getState().flushQueue(); });
      } else {
        await expect(page.getByRole('heading', { name: '오늘 체크 완료', exact: true })).toBeVisible();
        await expect(page.getByText('지원 요청이 기록됐어요.', { exact: true })).toBeVisible();
      }
      await expect.poll(async () => (await db.collection('checkins').where('userId', '==', uid).get()).size).toBe(1);
      const record = (await db.collection('checkins').where('userId', '==', uid).get()).docs[0].data();
      expect(record.productionId).toBe(productionId); expect(record.questionnaireVersion).toBe('ASDC_MORNING_V1');
      expect(record.answers.sleep_duration_min).toEqual({ responseState: 'ANSWERED', value: 480 });
      expect(record.answers.support_request_status).toEqual({ responseState: 'ANSWERED', value: scenario === 'online-support' ? 'YES' : 'NO' });
      expect(statuses).toContain(200);
      const final = await page.evaluate(async ({ uid, productionId }) => {
        const { loadMorningDraft } = await import('/src/utils/encryptedMorningDraft.ts');
        const { loadEncryptedQueue } = await import('/src/utils/encryptedQueueStorage.ts');
        return { partial: await loadMorningDraft(uid, productionId), queue: (await loadEncryptedQueue(uid)).length };
      }, { uid, productionId });
      expect(final).toEqual({ partial: null, queue: 0 });
      await page.goto('/me/today'); await expect(page.getByRole('heading', { name: '오늘 체크 완료', exact: true })).toBeVisible();
    } finally { await context.setOffline(false); await context.close(); await deleteApp(app); }
  });
}
