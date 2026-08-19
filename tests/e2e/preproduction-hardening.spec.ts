import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { deleteApp, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const projectId = 'demo-actorology-step2f';
const password = 'Synthetic-Step2I-Browser-Only!';
const runId = Date.now().toString();
const productionId = `synthetic_step2i_browser_${runId}`;
const onlineUser = {
  uid: `synthetic_step2i_browser_online_${runId}`,
  email: `synthetic_step2i_browser_online_${runId}@actorology.invalid`,
};
const offlineUser = {
  uid: `synthetic_step2i_browser_offline_${runId}`,
  email: `synthetic_step2i_browser_offline_${runId}@actorology.invalid`,
};

if (process.env.VITEST) {
  const vitestTest = (globalThis as unknown as {
    test: (name: string, implementation: () => void) => void;
  }).test;
  vitestTest('is executed only by the dedicated Playwright harness', () => undefined);
}

if (!process.env.VITEST) {
test.describe.serial('Step 2I local-safe Web/PWA hardening scenarios', () => {
  const adminApp = initializeApp({ projectId }, `step2i-browser-${runId}`);
  const auth = getAuth(adminApp);
  const firestore = getFirestore(adminApp);
  let context: BrowserContext;
  let page: Page;

  async function seedUser(user: typeof onlineUser, consented: boolean) {
    await auth.createUser({ uid: user.uid, email: user.email, password });
    await firestore.doc(`users/${user.uid}`).set({
      id: user.uid,
      displayName: 'Synthetic Step 2I Actor',
      email: user.email,
      role: 'actor',
      requestedRole: 'actor',
      status: 'approved',
      activeProductionId: productionId,
      productionIds: [productionId],
      ...(consented ? { consentVersion: 'v1', consentAcceptedAt: '2026-08-19T00:00:00.000Z' } : {}),
      privacySettings: { shareDetailedPain: false, shareCoachingMessage: false },
    });
    if (consented) {
      await firestore.doc(`users/${user.uid}/consents/v1`).set({
        id: 'v1', userId: user.uid, projectId: productionId,
        consentType: 'daily_check_privacy', consentVersion: 'v1',
        accepted: true, acceptedAt: '2026-08-19T00:00:00.000Z',
      });
    }
  }

  async function login(email: string) {
    await page.goto('/');
    await page.getByRole('button', { name: '본인 확인', exact: true }).click();
    await page.locator('input[type="email"]').fill(email);
    await page.locator('input[type="password"]').fill(password);
    await page.getByRole('button', { name: '본인 확인', exact: true }).click();
    await expect(page).not.toHaveURL(/\/$/);
  }

  async function completeDailyCheck(navigate = true) {
    if (navigate) await page.goto('/me/checkin');
    await expect(page.locator('.clinical-checkin-screen')).toBeVisible();
    const numericQuestions = [
      '수면 후 몸이 얼마나 회복된 느낌인가요?',
      '지금 피로감은 어느 정도인가요?',
      '지금 긴장 상태는 어느 정도인가요?',
      '지금 에너지 상태는 어떤가요?',
    ];
    for (const question of numericQuestions) {
      const section = page.locator('.clinical-question').filter({
        has: page.getByRole('heading', { name: question }),
      });
      await expect(section).toBeVisible();
      await section.locator('.checkin-score-option').first().click();
    }
    const areaSection = page.locator('.clinical-question').filter({
      has: page.getByRole('heading', { name: '오늘 부담이 느껴지는 부위가 있나요?' }),
    });
    await expect(areaSection).toBeVisible();
    await areaSection.locator('.checkin-chip').first().click();
    const sceneSection = page.locator('.clinical-question').filter({
      has: page.getByRole('heading', { name: '오늘 예정된 촬영 부담은 어느 정도인가요?' }),
    });
    await expect(sceneSection).toBeVisible();
    await sceneSection.locator('.checkin-score-option').first().click();
    await page.getByRole('button', { name: '체크 완료·저장' }).click();
  }

  test.beforeAll(async ({ browser }) => {
    if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST) {
      throw new Error('BROWSER_E2E_EMULATOR_ONLY_GUARD_FAILED');
    }
    await seedUser(onlineUser, false);
    await seedUser(offlineUser, true);
    await firestore.doc(`productions/${productionId}`).set({ title: 'Synthetic Step 2I Production', status: 'active' });
    context = await browser.newContext({ locale: 'ko-KR' });
    page = await context.newPage();
  });

  test.afterAll(async () => {
    await context?.setOffline(false).catch(() => undefined);
    await context?.close().catch(() => undefined);
    for (const user of [onlineUser, offlineUser]) {
      const legacy = await firestore.collection('checkins').where('userId', '==', user.uid).get();
      const canonical = await firestore.collection('__emulator_canonical_daily_checks').where('authenticatedActorId', '==', user.uid).get();
      const batch = firestore.batch();
      for (const item of [...legacy.docs, ...canonical.docs]) batch.delete(item.ref);
      batch.delete(firestore.doc(`users/${user.uid}/consents/v1`));
      batch.delete(firestore.doc(`users/${user.uid}`));
      await batch.commit();
      await auth.deleteUser(user.uid).catch(() => undefined);
    }
    await firestore.doc(`productions/${productionId}`).delete();
    await deleteApp(adminApp);
  });

  test('BROWSER-01 actor login uses only synthetic Auth Emulator identity', async () => {
    await login(onlineUser.email);
    await expect(page).toHaveURL(/\/me\/today/);
  });

  test('BROWSER-02 consent is explicitly accepted before Daily Check', async () => {
    await page.goto('/me/checkin');
    await expect(page).toHaveURL(/\/me\/consent/);
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: '동의하고 시작' }).click();
    await expect(page).toHaveURL(/\/me\/checkin/);
    expect((await firestore.doc(`users/${onlineUser.uid}/consents/v1`).get()).exists).toBe(true);
  });

  test('BROWSER-03 Daily Check completes through the authoritative Legacy path', async () => {
    await completeDailyCheck();
    await expect(page.getByRole('heading', { name: '오늘 기록이 완료되었습니다' })).toBeVisible();
    expect((await firestore.collection('checkins').where('userId', '==', onlineUser.uid).get()).size).toBe(1);
  });

  test('BROWSER-04 valid external App Check token path', async () => {
    test.skip(true, 'BLOCKED_BY_LOCAL_APP_CHECK_TEST_ENVIRONMENT');
  });

  test('BROWSER-05 rejected external App Check token path', async () => {
    test.skip(true, 'BLOCKED_BY_LOCAL_APP_CHECK_TEST_ENVIRONMENT');
  });

  test('BROWSER-06 session logout removes authenticated application access', async () => {
    await page.goto('/me/settings');
    await page.getByRole('button', { name: '로그아웃' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('button', { name: '본인 확인', exact: true })).toBeVisible();
  });

  test('BROWSER-07 canonical gate OFF creates no Canonical sidecar', async () => {
    expect((await firestore.collection('__emulator_canonical_daily_checks').where('authenticatedActorId', '==', onlineUser.uid).get()).size).toBe(0);
  });

  test('BROWSER-08 wrong-project App Check browser request', async () => {
    test.skip(true, 'BLOCKED_BY_LOCAL_APP_CHECK_TEST_ENVIRONMENT');
  });

  test('BROWSER-09 offline submission is queued without insecure network fallback', async () => {
    await login(offlineUser.email);
    await page.goto('/me/checkin');
    await expect(page.locator('.clinical-checkin-screen')).toBeVisible();
    await context.setOffline(true);
    await completeDailyCheck(false);
    await expect(page.getByRole('heading', { name: '기기에 안전하게 저장했습니다' })).toBeVisible();
    await context.setOffline(false);
  });

  test('BROWSER-10 Legacy remains authoritative when Canonical hardening is inactive', async () => {
    expect((await firestore.collection('checkins').where('userId', '==', onlineUser.uid).get()).size).toBe(1);
    expect((await firestore.collection('__emulator_canonical_daily_checks').where('authenticatedActorId', '==', onlineUser.uid).get()).size).toBe(0);
  });
});
}
