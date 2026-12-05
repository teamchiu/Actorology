import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const projectId = 'demo-actorology-step2f';
async function rows(page: Page, database: string, store: string) {
  return page.evaluate(async ({ database, store }) => {
    if (!(await indexedDB.databases()).some(entry => entry.name === database)) return [];
    const req = indexedDB.open(database);
    const db = await new Promise<IDBDatabase>((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });
    try {
      if (!db.objectStoreNames.contains(store)) return [];
      const read = db.transaction(store).objectStore(store).getAll();
      return await new Promise<Array<Record<string, unknown>>>(resolve => { read.onsuccess = () => resolve(read.result); });
    } finally { db.close(); }
  }, { database, store });
}
async function fill(page: Page, resume = false) {
  await expect(page.getByRole('heading', { name: '수면', exact: true })).toBeVisible();
  if (resume) await expect(page.getByRole('button', { name: '8시간', exact: true })).toHaveAttribute('aria-pressed', 'true');
  else await page.getByRole('button', { name: '8시간', exact: true }).click();
  await page.getByRole('button', { name: '4', exact: true }).click();
  await page.getByRole('button', { name: '다음', exact: true }).click();
  for (let i = 0; i < 4; i++) await page.locator('fieldset').nth(i).getByRole('button', { name: '3', exact: true }).click();
  await page.getByRole('button', { name: '다음', exact: true }).click();
  await page.getByRole('button', { name: '아니요', exact: true }).click();
  await page.getByRole('button', { name: '다음', exact: true }).click();
  await page.getByRole('checkbox').check();
}
async function mobileAudit(page: Page) {
  for (const width of [360, 390, 393, 430]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    for (const button of await page.locator('.actor-pilot__primary').all()) {
      const box = await button.boundingBox(); expect(box!.height).toBeGreaterThanOrEqual(44); expect(box!.width).toBeGreaterThanOrEqual(44);
    }
  }
}
if (process.env.VITEST) {
  (globalThis as unknown as { test: { skip: (name: string, fn: () => void) => void } }).test.skip(
    'Cold-offline acceptance requires dedicated built-PWA real-browser runner', () => undefined);
} else for (const scenario of ['cold-new', 'cold-resume', 'cold-pending', 'membership-revoked', 'consent-revoked',
  '429', '503', '500', 'identity-mismatch', 'corrupt-bootstrap', 'wrong-actor', 'wrong-actor-draft', 'wrong-production', 'misleading-online-hint', 'missing-key', 'shell-update', 'first-time'] as const) {
  const classification = ['429', '503', '500', 'identity-mismatch'].includes(scenario) ? 'SYNTHETIC_MOCK'
    : ['corrupt-bootstrap', 'wrong-actor', 'wrong-actor-draft', 'wrong-production', 'misleading-online-hint', 'missing-key', 'shell-update', 'first-time'].includes(scenario) ? 'REAL_BROWSER_OFFLINE_LOCAL' : 'REAL_BROWSER_REAL_EMULATOR';
  test(`${classification} ${scenario}: cold shell, encrypted state and truthful acknowledgement`, async ({ browser }) => {
    if (process.env.GCLOUD_PROJECT !== projectId || process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:18080' ||
        process.env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:19099') throw new Error('LOCAL_DEMO_ONLY');
    const run = `${Date.now()}-${scenario}`, uid = `synthetic-cold-${run}`, productionId = `synthetic-prod-${run}`;
    const app = initializeApp({ projectId }, run), db = getFirestore(app);
    const directory = await mkdtemp(path.join(tmpdir(), 'actorology-cold-browser-'));
    const launch = () => browser.browserType().launchPersistentContext(directory, { channel: 'msedge', headless: true,
      baseURL: 'http://127.0.0.1:5173', locale: 'ko-KR', viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    let context = await launch(), page = await context.newPage();
    const statuses: number[] = [];
    let coldStartAt = 0;
    const instrument = async (ctx: BrowserContext) => {
      // Only the pre-existing emulator-only Canonical fixture hook is attached.
      // The real final POST and real backend response are not mocked in real cases.
      await ctx.route('**/api/me/daily-check', async route => {
        if (route.request().method() !== 'POST') return route.continue();
        const body = route.request().postDataJSON();
        if (['429', '503', '500'].includes(scenario)) return route.fulfill({ status: Number(scenario), contentType: 'application/json', body: JSON.stringify({ error_code: 'SYNTHETIC_FAILURE' }) });
        if (scenario === 'identity-mismatch') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, userId: uid,
          productionId: 'WRONG_PRODUCTION', date: '2026-09-30', metrics: { date: '2026-09-30' }, questionnaireVersion: 'ASDC_MORNING_V1' }) });
        const day = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
        await route.continue({ postData: JSON.stringify({ ...body, canonicalSubmission: { kind: 'CLIENT_SUBMISSION', contractId: 'ACRDC-001',
          contractVersion: 'ACRDC-0.1-DRAFT', registryVersion: 'AMR-1.0-DRAFT', submissionId: `synthetic-${run}`,
          requestedProjectId: productionId, productionDayKey: day, questionnaireVersion: 'ASDC-Q-0.1', idempotencyKey: `synthetic-cold-${run}`,
          clientSubmittedAt: new Date().toISOString(), responses: [{ questionId: 'ASDC-SLP-01', fieldName: 'sleep_duration_min', responseState: 'ANSWERED', value: 480 }] } }) });
      });
    };
    const observe = () => page.on('response', response => { if (response.url().endsWith('/me/daily-check') && response.request().method() === 'POST') statuses.push(response.status()); });
    const coldReopen = async (url: string) => {
      await context.close(); context = await launch();
      await context.setOffline(true); // Network is OFF before any Actorlogy tab opens.
      if (scenario === 'misleading-online-hint') await context.addInitScript(() => Object.defineProperty(Navigator.prototype, 'onLine', { get: () => true }));
      await instrument(context); page = await context.newPage(); observe();
      const started = Date.now(); coldStartAt = started; await page.goto(url);
      test.info().annotations.push({ type: 'startup-navigation-ms', description: String(Date.now() - started) });
    };
    try {
      const email = `${uid}@actorology.invalid`, password = 'Synthetic-Cold-Only!';
      await getAuth(app).createUser({ uid, email, password });
      await db.doc(`users/${uid}`).set({ id: uid, displayName: 'Synthetic Actor', role: 'actor', status: 'approved',
        activeProductionId: productionId, productionIds: [productionId], consentVersion: 'v1' });
      await db.doc(`users/${uid}/consents/v1`).set({ userId: uid, consentType: 'daily_check_privacy', consentVersion: 'v1', accepted: true, acceptedAt: new Date().toISOString() });
      await db.doc(`productions/${productionId}`).set({ title: 'Synthetic Cold Production', status: 'active' });
      await page.goto('/');
      await page.evaluate(async () => { await navigator.serviceWorker.ready; });
      if (scenario !== 'first-time') {
        await page.getByRole('button', { name: '본인 확인', exact: true }).click();
        await page.locator('input[type=email]').fill(email); await page.locator('input[type=password]').fill(password);
        await page.getByRole('button', { name: '본인 확인', exact: true }).click();
        await expect(page).toHaveURL(/\/me\/today/);
        await expect.poll(async () => (await rows(page, 'actorology-offline-bootstrap', 'bootstrap')).length).toBe(1);
        // Same-day auto-sync requires a last-known SERVER day, not device time.
        // Wait for the existing Home clock read to persist that encrypted guard.
        await expect.poll(async () => page.evaluate(async actor => {
          const open = async (name: string) => { const req = indexedDB.open(name); return new Promise<IDBDatabase>(resolve => { req.onsuccess = () => resolve(req.result); }); };
          const read = <T,>(req: IDBRequest<T>) => new Promise<T>(resolve => { req.onsuccess = () => resolve(req.result); });
          const bootstrap = await open('actorology-offline-bootstrap');
          const sealed = await read(bootstrap.transaction('bootstrap').objectStore('bootstrap').get(actor)); bootstrap.close();
          const keys = await open('actorology-secure-queue'); const key = await read(keys.transaction('keys').objectStore('keys').get(actor)); keys.close();
          const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(sealed.iv) }, key.key, sealed.ciphertext);
          return JSON.parse(new TextDecoder().decode(plain)).serverSubmissionDay ?? '';
        }, uid)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
      if (scenario === 'corrupt-bootstrap' || scenario === 'wrong-actor') {
        await page.evaluate(async ({ uid, wrong }) => {
          const req = indexedDB.open('actorology-offline-bootstrap');
          const local = await new Promise<IDBDatabase>(resolve => { req.onsuccess = () => resolve(req.result); });
          const tx = local.transaction('bootstrap', 'readwrite'), store = tx.objectStore('bootstrap'), read = store.get(uid);
          read.onsuccess = () => { const value = read.result; if (wrong) { store.delete(uid); value.actorUid = 'different-actor'; } else value.ciphertext = new Uint8Array([1, 2, 3]).buffer; store.put(value); };
          await new Promise<void>(resolve => { tx.oncomplete = () => resolve(); }); local.close();
        }, { uid, wrong: scenario === 'wrong-actor' });
      }
      if (scenario === 'cold-resume' || scenario === 'wrong-production' || scenario === 'wrong-actor-draft' || scenario === 'missing-key' || scenario === 'shell-update') {
        await page.goto('/me/checkin'); await page.getByRole('button', { name: '8시간', exact: true }).click();
        await expect.poll(async () => (await rows(page, 'actorology-morning-partials', 'drafts')).length).toBe(1);
        if (scenario === 'wrong-production' || scenario === 'wrong-actor-draft') await page.evaluate(async wrongActor => {
          const req = indexedDB.open('actorology-morning-partials');
          const local = await new Promise<IDBDatabase>(resolve => { req.onsuccess = () => resolve(req.result); });
          const tx = local.transaction('drafts', 'readwrite'), store = tx.objectStore('drafts'), read = store.getAll();
          read.onsuccess = () => { const value = read.result[0]; store.delete(value.id); if (wrongActor) value.actorId = 'different-actor'; else value.productionId = 'different-production'; value.id = JSON.stringify(['ACTOR_DAILY_CHECK_PARTIAL_V1', value.actorId, value.productionId]); store.put(value); };
          await new Promise<void>(resolve => { tx.oncomplete = () => resolve(); }); local.close();
        }, scenario === 'wrong-actor-draft');
      }
      if (scenario === 'missing-key') await page.evaluate(async uid => {
        const req = indexedDB.open('actorology-secure-queue');
        const local = await new Promise<IDBDatabase>(resolve => { req.onsuccess = () => resolve(req.result); });
        const tx = local.transaction('keys', 'readwrite'); tx.objectStore('keys').delete(uid);
        await new Promise<void>(resolve => { tx.oncomplete = () => resolve(); }); local.close();
      }, uid);
      if (scenario === 'shell-update') {
        await page.evaluate(async () => { await fetch('/__cold-offline-test/fail-worker-once', { method: 'POST' }); });
        test.info().annotations.push({ type: 'SYNTHETIC_MOCK', description: 'Local static SW update returns 503 once; actual browser lifecycle and subsequent rebuilt shell are used.' });
        await context.setOffline(true);
        expect(await page.evaluate(async () => { try { await (await navigator.serviceWorker.ready).update(); return false; } catch { return true; } })).toBe(true);
        await page.reload(); await expect(page.getByRole('button', { name: '8시간', exact: true })).toHaveAttribute('aria-pressed', 'true');
        await context.setOffline(false);
        expect(await page.evaluate(async () => (await fetch('/__cold-offline-test/update', { method: 'POST' })).ok)).toBe(true);
        await page.evaluate(async () => { await (await navigator.serviceWorker.ready).update(); });
        await expect.poll(async () => page.evaluate(async () => Boolean((await navigator.serviceWorker.ready).waiting))).toBe(true);
        expect(await page.evaluate(async () => (await navigator.serviceWorker.ready).active?.state)).toBe('activated');
        // No skipWaiting: new worker waits while the old form remains alive.
        await expect(page.getByRole('button', { name: '8시간', exact: true })).toHaveAttribute('aria-pressed', 'true');
        await coldReopen('/me/checkin');
        await expect(page.getByRole('button', { name: '8시간', exact: true })).toHaveAttribute('aria-pressed', 'true');
        expect(await page.locator('meta[name=synthetic-shell-version]').getAttribute('content')).toBe('2');
        return;
      }
      await coldReopen('/me/today');
      if (['first-time', 'corrupt-bootstrap', 'wrong-actor', 'missing-key'].includes(scenario)) {
        await expect(page.getByText('처음 사용하려면 인터넷 연결이 필요해요.')).toBeVisible();
        await mobileAudit(page);
        await page.goto('/me/checkin'); await expect(page.locator('fieldset')).toHaveCount(0);
        if (scenario === 'corrupt-bootstrap') expect((await rows(page, 'actorology-offline-bootstrap', 'bootstrap')).length).toBe(1);
        if (scenario === 'missing-key') {
          expect((await rows(page, 'actorology-morning-partials', 'drafts')).length).toBe(1);
          expect((await rows(page, 'actorology-offline-bootstrap', 'bootstrap')).length).toBe(1);
          expect((await rows(page, 'actorology-secure-queue', 'keys')).length).toBe(0); // No replacement key on blocked boot.
        }
        return;
      }
      await expect(page.getByText('Synthetic Cold Production')).toBeVisible();
      await expect(page.getByRole('heading', { name: '오늘', exact: true })).toBeVisible();
      test.info().annotations.push({ type: 'cold-home-render-ms', description: String(Date.now() - coldStartAt) });
      if (scenario === 'cold-new') await page.screenshot({ path: test.info().outputPath('cold-offline-home.png') });
      await mobileAudit(page);
      if (scenario === 'membership-revoked') await db.doc(`users/${uid}`).update({ productionIds: [], activeProductionId: '' });
      if (scenario === 'consent-revoked') await db.doc(`users/${uid}/consents/v1`).update({ revoked: true });
      await page.getByRole('button', { name: scenario === 'cold-resume' ? '이어하기' : '오늘 체크 시작', exact: true }).click();
      if (scenario === 'wrong-production' || scenario === 'wrong-actor-draft') {
        await expect(page.getByRole('button', { name: '8시간', exact: true })).toHaveAttribute('aria-pressed', 'false');
        expect((await rows(page, 'actorology-morning-partials', 'drafts')).length).toBe(1); return;
      }
      if (scenario === 'cold-new') {
        await page.getByRole('button', { name: '8시간', exact: true }).click();
        await expect.poll(async () => (await rows(page, 'actorology-morning-partials', 'drafts')).length).toBe(1);
        await page.reload(); await expect(page.getByRole('button', { name: '8시간', exact: true })).toHaveAttribute('aria-pressed', 'true');
        await page.screenshot({ path: test.info().outputPath('cold-offline-partial.png') });
      }
      await fill(page, scenario === 'cold-resume' || scenario === 'cold-new');
      await page.getByRole('button', { name: '오늘 체크 완료하기', exact: true }).click();
      await expect(page.getByRole('heading', { name: '기기에 안전하게 저장했습니다', exact: true })).toBeVisible();
      expect((await db.collection('checkins').where('userId', '==', uid).get()).size).toBe(0);
      const beforePartial = await rows(page, 'actorology-morning-partials', 'drafts');
      await coldReopen('/me/today');
      await expect(page.getByRole('heading', { name: '기기에 안전하게 저장됨', exact: true })).toBeVisible();
      if (scenario === 'misleading-online-hint') return; // Actual network is OFF despite a deliberately wrong browser hint.
      if (scenario === 'cold-new') await page.screenshot({ path: test.info().outputPath('offline-pending.png') });
      expect((await rows(page, 'actorology-secure-queue', 'queue')).length).toBe(1);
      const cacheUrls = await page.evaluate(async () => {
        const urls: string[] = [];
        for (const name of await caches.keys()) for (const req of await (await caches.open(name)).keys()) urls.push(req.url);
        return urls;
      });
      expect(cacheUrls.every(url => !/\/api\/|identitytoolkit|firestore|securetoken|dashboard-|controlCenter-|report-|members-/.test(url))).toBe(true);
      expect(JSON.stringify(beforePartial)).not.toMatch(/sleep_duration_min|support_request_note|refreshToken|idToken/);
      const bootstrapRows = await rows(page, 'actorology-offline-bootstrap', 'bootstrap');
      expect(Object.keys(bootstrapRows[0]).sort()).toEqual(['actorUid', 'ciphertext', 'iv']);
      const privacy = await page.evaluate(async ({ uid, productionId }) => {
        const readDb = async (name: string) => {
          const req = indexedDB.open(name); return new Promise<IDBDatabase>(resolve => { req.onsuccess = () => resolve(req.result); });
        };
        const keyDb = await readDb('actorology-secure-queue'), bootstrapDb = await readDb('actorology-offline-bootstrap');
        const keyReq = keyDb.transaction('keys').objectStore('keys').get(uid);
        const keyRow = await new Promise<{ key: CryptoKey }>(resolve => { keyReq.onsuccess = () => resolve(keyReq.result); });
        const sealedReq = bootstrapDb.transaction('bootstrap').objectStore('bootstrap').get(uid);
        const sealed = await new Promise<{ iv: ArrayBuffer; ciphertext: ArrayBuffer }>(resolve => { sealedReq.onsuccess = () => resolve(sealedReq.result); });
        const bytes = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(sealed.iv) }, keyRow.key, sealed.ciphertext);
        const body = JSON.parse(new TextDecoder().decode(bytes));
        let leaked = false;
        for (const name of await caches.keys()) for (const req of await (await caches.open(name)).keys()) {
          const response = await (await caches.open(name)).match(req);
          if (/text|json|javascript/.test(response?.headers.get('content-type') ?? '')) {
            const text = await response!.text(); if (text.includes(uid) || text.includes(productionId)) leaked = true;
          }
        }
        keyDb.close(); bootstrapDb.close();
        return { extractable: keyRow.key.extractable, algorithm: keyRow.key.algorithm.name, fields: Object.keys(body).sort(),
          actorMatches: body.actorUid === uid, productionMatches: body.productionId === productionId, leaked };
      }, { uid, productionId });
      expect(privacy).toMatchObject({ extractable: false, algorithm: 'AES-GCM', actorMatches: true, productionMatches: true, leaked: false });
      // Old/bootstrap re-verification records remain valid without optional
      // encrypted day proof; unknown proof is held for review, never relabelled.
      expect(privacy.fields.filter(field => field !== 'serverSubmissionDay')).toEqual(['actorUid', 'consentVersion', 'lastVerifiedAt', 'membershipVerified', 'productionId', 'productionLabel', 'schemaVersion']);
      await context.setOffline(false);
      if (scenario.startsWith('cold-')) {
        await expect(page.getByRole('heading', { name: '오늘 체크 완료', exact: true })).toBeVisible();
        if (scenario === 'cold-new') await page.screenshot({ path: test.info().outputPath('reconnect-completed.png') });
        expect(statuses).toEqual([200]);
        const authoritative = await db.collection('checkins').where('userId', '==', uid).get();
        const candidates = await db.collection('__emulator_canonical_daily_checks').where('authenticatedActorId', '==', uid).get();
        expect(authoritative.size).toBe(1); expect(candidates.size).toBe(1);
        expect(authoritative.docs[0].data().productionId).toBe(productionId);
        expect(authoritative.docs[0].createTime.toMillis()).toBeLessThanOrEqual(candidates.docs[0].createTime.toMillis());
        expect(await rows(page, 'actorology-secure-queue', 'queue')).toHaveLength(0);
        expect(await rows(page, 'actorology-morning-partials', 'drafts')).toHaveLength(0);
      } else {
        if (scenario === 'membership-revoked' || scenario === 'consent-revoked') {
          await expect.poll(async () => (await rows(page, 'actorology-offline-bootstrap', 'bootstrap')).length).toBe(0);
          expect(statuses).toEqual([]); // Server-only preflight blocks before POST.
        } else await expect.poll(() => statuses.length).toBe(1);
        await expect(page.getByText('작품·동의 상태 또는 연결을 확인한 뒤 다시 시도해 주세요. 답변은 기기에 보관합니다.')).toBeVisible();
        await expect(page.getByRole('button', { name: '전송 대기 · 다시 시도', exact: true })).toBeVisible();
        await expect.poll(async () => (await rows(page, 'actorology-secure-queue', 'queue')).length).toBe(1);
        expect((await rows(page, 'actorology-morning-partials', 'drafts')).length).toBe(1);
        expect((await db.collection('checkins').where('userId', '==', uid).get()).size).toBe(0);
        expect((await db.collection('__emulator_canonical_daily_checks').where('authenticatedActorId', '==', uid).get()).size).toBe(0);
        await expect(page.getByRole('heading', { name: '오늘 체크 완료', exact: true })).not.toBeVisible();
      }
    } finally { await context.close(); await deleteApp(app); }
  });
}
