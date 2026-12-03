import { expect, test } from '@playwright/test';
import { deleteApp, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const projectId = 'demo-actorology-step2f';
const runId = Date.now().toString();
const uid = `synthetic_daily_check_browser_${runId}`;
const email = `${uid}@actorology.invalid`;
const password = 'Synthetic-Browser-Only!';
const productionId = `synthetic_daily_check_production_${runId}`;
const otherProductionId = `synthetic_daily_check_other_${runId}`;
const marker = 'SYNTHETIC_OFFLINE_AREA_MARKER';

if (process.env.VITEST) {
  (globalThis as unknown as { test: (name: string, fn: () => void) => void }).test(
    'Daily Check browser storage runs in its dedicated Playwright harness', () => undefined);
}

if (!process.env.VITEST) {
test('real browser IndexedDB keeps encrypted offline Daily Check through reload and verified sync', async ({ browser }) => {
  if (process.env.GCLOUD_PROJECT !== projectId ||
    process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:18080' ||
    process.env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:19099' ||
    process.env.ACTOROLOGY_DAILY_CHECK_STORAGE_MODE !== 'LEGACY_COMPAT') {
    throw new Error('BROWSER_E2E_EMULATOR_ONLY_GUARD_FAILED');
  }
  const app = initializeApp({ projectId }, `daily-check-browser-${runId}`);
  const auth = getAuth(app), db = getFirestore(app);
  const context = await browser.newContext({ locale: 'ko-KR' });
  const page = await context.newPage();
  try {
    await auth.createUser({ uid, email, password });
    await db.doc(`users/${uid}`).set({ id: uid, displayName: 'Synthetic Actor', email,
      role: 'actor', requestedRole: 'actor', status: 'approved',
      activeProductionId: productionId, productionIds: [productionId, otherProductionId],
      consentVersion: 'v1', consentAcceptedAt: new Date().toISOString(),
      privacySettings: { shareDetailedPain: false, shareCoachingMessage: false } });
    await db.doc(`users/${uid}/consents/v1`).set({ id: 'v1', userId: uid,
      projectId: productionId, consentType: 'daily_check_privacy', consentVersion: 'v1',
      accepted: true, acceptedAt: new Date().toISOString() });
    await db.doc(`productions/${productionId}`).set({ title: 'Synthetic Daily Check Production', status: 'active' });

    await page.goto('/');
    await page.getByRole('button', { name: '본인 확인', exact: true }).click();
    await page.locator('input[type="email"]').fill(email);
    await page.locator('input[type="password"]').fill(password);
    await page.getByRole('button', { name: '본인 확인', exact: true }).click();
    await expect(page).toHaveURL(/\/me\/today/);
    await expect.poll(async () => page.evaluate(async () => {
      const { useAuthStore } = await import('/src/stores/useAuthStore.ts');
      return useAuthStore.getState().offlineContext?.serverSubmissionDay;
    })).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const morningClock = page.waitForResponse(response => response.url().includes('/me/window') && response.status() === 200);
    await page.goto('/me/checkin');
    await morningClock;
    // Frozen ACTOR_FLOW: /me/checkin is Morning; Legacy remains backend compatible.
    await expect(page.getByRole('heading', { name: '수면', exact: true })).toBeVisible();
    await page.getByRole('button', { name: '8시간', exact: true }).click();
    await page.getByRole('button', { name: '4', exact: true }).click();
    await expect.poll(async () => page.evaluate(async () => {
      const { useMorningDraftStore } = await import('/src/stores/useMorningDraftStore.ts');
      return useMorningDraftStore.getState().draft?.serverSubmissionDay;
    })).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    await context.setOffline(true);
    await page.getByRole('button', { name: '다음', exact: true }).click();
    for (let field = 0; field < 4; field++) await page.locator('fieldset').nth(field).getByRole('button', { name: '3', exact: true }).click();
    await page.getByRole('button', { name: '다음', exact: true }).click();
    await page.getByRole('button', { name: '예', exact: true }).click();
    await page.getByRole('textbox').fill(marker);
    await page.getByRole('button', { name: '다음', exact: true }).click();
    if (await page.getByRole('checkbox').count()) await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: '오늘 체크 완료하기', exact: true }).click();
    await expect(page.getByRole('heading', { name: '기기에 안전하게 저장했습니다' })).toBeVisible();
    expect((await db.collection('checkins').where('userId', '==', uid).get()).size).toBe(0);

    const stored = await page.evaluate(async (sentinel) => {
      const request = indexedDB.open('actorology-secure-queue');
      const database = await new Promise<IDBDatabase>((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const rows = await new Promise<Array<Record<string, unknown>>>((resolve, reject) => {
        const transaction = database.transaction('queue', 'readonly');
        const read = transaction.objectStore('queue').getAll();
        read.onsuccess = () => resolve(read.result as Array<Record<string, unknown>>);
        read.onerror = () => reject(read.error);
      });
      database.close();
      const row = rows[0];
      return { count: rows.length, hasCiphertext: row?.ciphertext instanceof ArrayBuffer,
        plaintextInCiphertext: row?.ciphertext instanceof ArrayBuffer &&
          new TextDecoder().decode(row.ciphertext).includes(sentinel),
        hasPlaintextProperty: Object.keys(row ?? {}).some((key) => /answers|focusArea|payload/i.test(key)),
        plaintextInLocalStorage: Object.values(localStorage).some((value) => String(value).includes(sentinel)),
        plaintextInSessionStorage: Object.values(sessionStorage).some((value) => String(value).includes(sentinel)),
        plaintextInStoredMetadata: JSON.stringify({ ...row, ciphertext: undefined, iv: undefined }).includes(sentinel) };
    }, marker);
    expect(stored).toEqual({ count: 1, hasCiphertext: true, plaintextInCiphertext: false,
      hasPlaintextProperty: false,
      plaintextInLocalStorage: false, plaintextInSessionStorage: false,
      plaintextInStoredMetadata: false });

    await page.route('**/me/daily-check', (route) => route.abort());
    await context.setOffline(false);
    await page.reload();
    await expect(page).toHaveURL(/\/me\//);
    const restored = await page.evaluate(async (actorId) => {
      const { loadEncryptedQueue } = await import('/src/utils/encryptedQueueStorage.ts');
      const items = await loadEncryptedQueue(actorId);
      return { count: items.length, matches: items[0]?.payload.answers &&
        (items[0].payload.answers as { support_request_note?: { value?: string } }).support_request_note?.value === 'SYNTHETIC_OFFLINE_AREA_MARKER' };
    }, uid);
    expect(restored).toEqual({ count: 1, matches: true });

    await expect.poll(async () => page.evaluate(async (actorId) => {
      const { useAuthStore } = await import('/src/stores/useAuthStore.ts');
      const state = useAuthStore.getState();
      return state.user?.uid === actorId && state.profile?.role === 'actor' && !state.isLocked;
    }, uid)).toBe(true);

    await page.unroute('**/me/daily-check');
    const postStatuses: number[] = [];
    page.on('response', (response) => {
      if (response.url().includes('/me/daily-check') && response.request().method() === 'POST') {
        postStatuses.push(response.status());
      }
    });
    await page.evaluate(async () => {
      const { useOfflineQueueStore } = await import('/src/stores/useOfflineQueueStore.ts');
      await useOfflineQueueStore.getState().flushQueue();
    });
    // Reload can already own the flush lock. Observe its acknowledgement rather
    // than treating the second, intentionally coalesced flush as synchronous.
    await expect.poll(async () => ({ posted: postStatuses.length > 0,
      state: await page.evaluate(async () => {
        const { useOfflineQueueStore } = await import('/src/stores/useOfflineQueueStore.ts');
        const { loadEncryptedQueue } = await import('/src/utils/encryptedQueueStorage.ts');
        const { useAuthStore } = await import('/src/stores/useAuthStore.ts');
        const state = useOfflineQueueStore.getState();
        const auth = useAuthStore.getState();
        const queue = auth.user ? await loadEncryptedQueue(auth.user.uid) : [];
        return { pending: state.pendingCount, syncing: Boolean(state.syncingScope),
          review: Boolean(state.dateReviewScope), retry: Boolean(state.retryScope),
          originDay: queue[0]?.payload.serverSubmissionDay, deviceDay: queue[0]?.date };
      }) }), { message: 'queued sync must issue a Daily Check POST' }).toMatchObject({ posted: true });
    expect(postStatuses).toContain(200);
    await expect.poll(async () => (await db.collection('checkins').where('userId', '==', uid).get()).size).toBe(1);
    const acceptedDate = new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const completion = await page.evaluate(async ({ actorId, project, date }) => {
      const { useOfflineQueueStore } = await import('/src/stores/useOfflineQueueStore.ts');
      const { getTodayMetricsCache } = await import('/src/utils/storage.ts');
      return { pending: useOfflineQueueStore.getState().pendingCount,
        cached: getTodayMetricsCache({ uid: actorId, productionId: project, dateKey: date }) !== null };
    }, { actorId: uid, project: productionId, date: acceptedDate });
    expect(completion).toEqual({ pending: 0, cached: true });

    await page.evaluate(async ({ actorId, project, date }) => {
      const { useOfflineQueueStore } = await import('/src/stores/useOfflineQueueStore.ts');
      await useOfflineQueueStore.getState().enqueue({ userId: actorId, productionId: project, date,
        answers: { perceivedRecovery: 4, fatigue: 2, mentalTension: 2, energyLevel: 4,
          focusArea: 'General', sceneDemand: 2 } });
    }, { actorId: uid, project: otherProductionId, date: acceptedDate });
    await page.route('**/me/daily-check', (route) => route.fulfill({ status: 200,
      contentType: 'application/json', body: JSON.stringify({ success: true, userId: uid,
        productionId, date: acceptedDate, metrics: { date: acceptedDate } }) }));
    await page.evaluate(async () => {
      const { useOfflineQueueStore } = await import('/src/stores/useOfflineQueueStore.ts');
      await useOfflineQueueStore.getState().flushQueue();
    });
    const mismatch = await page.evaluate(async ({ actorId, project, date }) => {
      const { loadEncryptedQueue } = await import('/src/utils/encryptedQueueStorage.ts');
      const { getTodayMetricsCache } = await import('/src/utils/storage.ts');
      return { pending: (await loadEncryptedQueue(actorId)).length,
        cached: getTodayMetricsCache({ uid: actorId, productionId: project, dateKey: date }) !== null };
    }, { actorId: uid, project: otherProductionId, date: acceptedDate });
    expect(mismatch).toEqual({ pending: 1, cached: false });
    await page.unroute('**/me/daily-check');
    for (const [status, code] of [[429, 'TOO_MANY_REQUESTS'], [503, 'CLIENT_UPGRADE_REQUIRED']] as const) {
      await page.route('**/me/daily-check', (route) => route.fulfill({ status,
        contentType: 'application/json', body: JSON.stringify({ error_code: code, message: code }) }));
      await page.evaluate(async () => {
        const { useOfflineQueueStore } = await import('/src/stores/useOfflineQueueStore.ts');
        await useOfflineQueueStore.getState().flushQueue();
      });
      const retained = await page.evaluate(async ({ actorId, project, date }) => {
        const { loadEncryptedQueue } = await import('/src/utils/encryptedQueueStorage.ts');
        const { getTodayMetricsCache } = await import('/src/utils/storage.ts');
        return { pending: (await loadEncryptedQueue(actorId)).length,
          cached: getTodayMetricsCache({ uid: actorId, productionId: project, dateKey: date }) !== null };
      }, { actorId: uid, project: otherProductionId, date: acceptedDate });
      expect(retained).toEqual({ pending: 1, cached: false });
      await page.unroute('**/me/daily-check');
    }
    await db.doc(`checkins/dc2:${encodeURIComponent(uid)}:${encodeURIComponent(otherProductionId)}:${acceptedDate}`)
      .create({ userId: uid, productionId: otherProductionId, date: acceptedDate,
        metrics: { date: acceptedDate, readiness: 17 }, answers: { focusArea: 'General' } });
    const lookups = await page.evaluate(async ({ actorId, first, second, date }) => {
      const { firebaseService } = await import('/src/services/firebaseService.ts');
      const legacy = await firebaseService.getTodayCheckin(actorId, date, first);
      const scoped = await firebaseService.getTodayCheckin(actorId, date, second);
      return [legacy?.productionId, scoped?.productionId];
    }, { actorId: uid, first: productionId, second: otherProductionId, date: acceptedDate });
    expect(lookups).toEqual([productionId, otherProductionId]);
    for (const offsetDays of [-1, 1]) {
      await page.clock.setFixedTime(new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000));
      await page.route('**/me/daily-check', (route) => route.fulfill({ status: 200,
        contentType: 'application/json', body: JSON.stringify({ success: true, userId: uid,
          productionId, date: acceptedDate, metrics: { date: acceptedDate } }) }));
      const verifiedDate = await page.evaluate(async ({ actorId, project, date }) => {
        const { submitDailyCheck } = await import('/src/services/checkinSubmission.ts');
        const result = await submitDailyCheck({ userId: actorId, productionId: project, date,
          answers: { perceivedRecovery: 3, fatigue: 3, mentalTension: 3, energyLevel: 3,
            focusArea: 'General', sceneDemand: 3 } });
        return result.date;
      }, { actorId: uid, project: productionId, date: acceptedDate });
      expect(verifiedDate).toBe(acceptedDate);
      await page.unroute('**/me/daily-check');
    }
  } finally {
    await context.setOffline(false).catch(() => undefined);
    await context.close();
    const records = await db.collection('checkins').where('userId', '==', uid).get();
    const batch = db.batch();
    for (const record of records.docs) batch.delete(record.ref);
    batch.delete(db.doc(`users/${uid}/consents/v1`));
    batch.delete(db.doc(`users/${uid}`));
    batch.delete(db.doc(`productions/${productionId}`));
    await batch.commit();
    await auth.deleteUser(uid).catch(() => undefined);
    await deleteApp(app);
  }
});
}
