import { expect, test, type Page } from '@playwright/test';

if (process.env.VITEST) {
  (globalThis as unknown as { test: { skip: (name: string, fn: () => void) => void } }).test.skip(
    'Morning isolated browser probes require the dedicated Playwright runner', () => undefined);
} else {
const uid = 'synthetic-morning-isolated', productionId = 'synthetic-morning-isolated-production';
async function boot(page: Page) {
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.port === '5173' && url.hostname === '127.0.0.1') return route.continue();
    if (url.pathname.endsWith('/me/window')) return route.fulfill({ json: { serverDate: new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' }) } });
    return route.abort();
  });
  await page.goto('/'); await page.getByRole('button', { name: '본인 확인', exact: true }).waitFor();
  await page.evaluate(async ({ uid, productionId }) => {
    const { firebaseService } = await import('/src/services/firebaseService.ts');
    const { useAuthStore } = await import('/src/stores/useAuthStore.ts');
    firebaseService.getTodayCheckin = async () => null;
    firebaseService.getRecentSubmissionDates = async () => [];
    useAuthStore.setState({ user: { uid, getIdToken: async () => 'synthetic-no-credential' } as never,
      profile: { role: 'actor', status: 'approved', productionIds: [productionId], activeProductionId: productionId,
        consentVersion: 'v1' } as never, isLocked: false, loading: false });
    window.history.pushState({}, '', '/me/checkin'); window.dispatchEvent(new PopStateEvent('popstate'));
  }, { uid, productionId });
  await expect(page.getByRole('heading', { name: '오늘', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '오늘 체크 시작', exact: true }).click();
  await expect(page.getByRole('heading', { name: '수면', exact: true })).toBeVisible();
}
async function review(page: Page) {
  await page.getByRole('button', { name: '8시간', exact: true }).click();
  await page.getByRole('button', { name: '4', exact: true }).click();
  await page.getByRole('button', { name: '다음', exact: true }).click();
  for (let i = 0; i < 4; i++) await page.locator('fieldset').nth(i).getByRole('button', { name: '3', exact: true }).click();
  await page.getByRole('button', { name: '다음', exact: true }).click();
  await page.getByRole('button', { name: '아니요', exact: true }).click();
  expect(await page.getByRole('textbox').count()).toBe(0);
  await page.getByRole('button', { name: '다음', exact: true }).click();
  const checkbox = page.getByRole('checkbox'); if (await checkbox.count()) await checkbox.check();
}
for (const status of [429, 422, 503, 500]) test(`SYNTHETIC_MOCK HTTP ${status} preserves real encrypted partial and no false completion`, async ({ page }) => {
  await boot(page); await review(page);
  await page.route('**/me/daily-check', route => route.fulfill({ status, json: { error_code: 'SYNTHETIC_ERROR' } }));
  await page.getByRole('button', { name: '오늘 체크 완료하기' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  expect(await page.getByRole('heading', { name: '오늘 체크 완료', exact: true }).count()).toBe(0);
  const retained = await page.evaluate(async ({ uid, productionId }) => {
    const { loadMorningDraft } = await import('/src/utils/encryptedMorningDraft.ts');
    return (await loadMorningDraft(uid, productionId))?.answers.sleep_duration_min;
  }, { uid, productionId });
  expect(retained).toEqual({ responseState: 'ANSWERED', value: 480 });
  if (status === 429) await page.screenshot({ path: test.info().outputPath('error-429-390.png'), fullPage: true });
});
test('SYNTHETIC_MOCK wrong response identity never clears encrypted draft or caches success', async ({ page }) => {
  await boot(page); await review(page);
  await page.route('**/me/daily-check', route => route.fulfill({ json: { success: true, userId: uid,
    productionId: 'synthetic-wrong-production', date: '2026-09-30', questionnaireVersion: 'ASDC_MORNING_V1', metrics: { date: '2026-09-30' } } }));
  await page.getByRole('button', { name: '오늘 체크 완료하기' }).click(); await expect(page.getByRole('alert')).toBeVisible();
  expect(await page.evaluate(() => Object.keys(sessionStorage).filter(key => key.startsWith('actorlogy:checkin-session:')))).toEqual([]);
  const retained = await page.evaluate(async ({ uid, productionId }) => {
    const { loadMorningDraft } = await import('/src/utils/encryptedMorningDraft.ts'); return !!await loadMorningDraft(uid, productionId);
  }, { uid, productionId }); expect(retained).toBe(true);
});
test('SYNTHETIC_MOCK actual browser crypto, scope isolation, stable key and non-destructive decrypt failure', async ({ page }) => {
  await boot(page); await review(page);
  const result = await page.evaluate(async ({ uid, productionId }) => {
    const { loadMorningDraft, saveMorningDraft, clearMorningDraft } = await import('/src/utils/encryptedMorningDraft.ts');
    const { useMorningDraftStore } = await import('/src/stores/useMorningDraftStore.ts');
    await useMorningDraftStore.getState().flush();
    const original = (await loadMorningDraft(uid, productionId))!;
    const another = { ...original, productionId: 'synthetic-other-production', revision: crypto.randomUUID() };
    await saveMorningDraft(another);
    const isolated = await loadMorningDraft('synthetic-other-actor', productionId);
    const other = await loadMorningDraft(uid, another.productionId);
    const staleAck = await clearMorningDraft(uid, productionId, 'synthetic-wrong-revision');
    const dbRequest = indexedDB.open('actorology-secure-queue');
    const keys = await new Promise<IDBDatabase>((resolve, reject) => { dbRequest.onsuccess = () => resolve(dbRequest.result); dbRequest.onerror = () => reject(dbRequest.error); });
    const readKey = () => new Promise<CryptoKey>(resolve => { const req = keys.transaction('keys').objectStore('keys').get(uid); req.onsuccess = () => resolve(req.result.key); });
    const key = await readKey();
    const sentinel = new TextEncoder().encode('SYNTHETIC_KEY_STABILITY');
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, sentinel);
    await saveMorningDraft({ ...original, revision: crypto.randomUUID() });
    const stable = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await readKey(), sealed)) === 'SYNTHETIC_KEY_STABILITY';
    keys.close();
    const req = indexedDB.open('actorology-morning-partials');
    const db = await new Promise<IDBDatabase>(resolve => { req.onsuccess = () => resolve(req.result); });
    const corruptId = JSON.stringify(['ACTOR_DAILY_CHECK_PARTIAL_V1', uid, productionId]);
    await new Promise<void>(resolve => { const tx = db.transaction('drafts', 'readwrite'), store = tx.objectStore('drafts'), get = store.get(corruptId);
      get.onsuccess = () => store.put({ ...get.result, ciphertext: new Uint8Array([1, 2, 3]).buffer }); tx.oncomplete = () => resolve(); });
    let decryptFailed = false, replacementRejected = false;
    try { await loadMorningDraft(uid, productionId); } catch { decryptFailed = true; }
    try { await saveMorningDraft({ ...original, revision: crypto.randomUUID() }); } catch { replacementRejected = true; }
    const preserved = await new Promise<boolean>(resolve => { const get = db.transaction('drafts').objectStore('drafts').get(corruptId); get.onsuccess = () => resolve(get.result.ciphertext.byteLength === 3); });
    db.close();
    return { isolated: isolated === null, other: other?.productionId === another.productionId,
      staleAck, nonExtractable: !key.extractable, stable, decryptFailed, replacementRejected, preserved };
  }, { uid, productionId });
  expect(result).toEqual({ isolated: true, other: true, staleAck: false, nonExtractable: true, stable: true,
    decryptFailed: true, replacementRejected: true, preserved: true });
});
test('UI_ONLY mobile steps: no overflow, >=48px choices, support conditional and privacy-safe review', async ({ page }) => {
  await boot(page);
  for (const width of [360, 390, 393, 430]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  const target = await page.getByRole('button', { name: '8시간', exact: true }).boundingBox(); expect(target!.height).toBeGreaterThanOrEqual(48);
  await page.screenshot({ path: test.info().outputPath('sleep-390.png'), fullPage: true });
  await page.getByRole('button', { name: '8시간', exact: true }).click(); await page.getByRole('button', { name: '다음', exact: true }).click();
  await page.screenshot({ path: test.info().outputPath('condition-390.png'), fullPage: true });
  await page.getByRole('button', { name: '다음', exact: true }).click(); await page.getByRole('button', { name: '예', exact: true }).click();
  await expect(page.getByRole('textbox')).toBeVisible();
  expect(await page.locator('fieldset[data-question-id="ASDC-BDY-01"] input').count()).toBe(0);
  await page.screenshot({ path: test.info().outputPath('support-390.png'), fullPage: true });
  await page.getByRole('button', { name: '아니요', exact: true }).click(); await expect(page.getByRole('textbox')).toHaveCount(0);
});
}
