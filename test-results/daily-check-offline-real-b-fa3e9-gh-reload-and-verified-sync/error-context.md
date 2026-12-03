# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: daily-check-offline.spec.ts >> real browser IndexedDB keeps encrypted offline Daily Check through reload and verified sync
- Location: tests\e2e\daily-check-offline.spec.ts:21:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('.clinical-checkin-screen')
Expected: visible
Timeout: 10000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 10000ms
  - waiting for locator('.clinical-checkin-screen')

```

```yaml
- main:
  - link "Actorlogy TEAM CHIU":
    - /url: /me/today
  - text: Synthetic Daily Check Production
  - paragraph: Morning Check · 1/4
  - heading "수면" [level=1]
  - progressbar "1 / 4"
  - paragraph: 30초 정도면 끝나요. 필요하면 TEAM CHIU에 지원 요청을 남길 수 있어요.
  - group "가장 최근의 주 수면에서 실제로 잠든 시간은 총 몇 분이었나요?":
    - text: 가장 최근의 주 수면에서 실제로 잠든 시간은 총 몇 분이었나요?
    - paragraph: 시간과 분을 합산한 분 단위로 기록합니다.
    - text: 수면 시간 (분)
    - slider "수면 시간 (분)": "0"
    - paragraph: 아직 선택하지 않았어요
    - button "6시간"
    - button "7시간"
    - button "8시간"
    - button "9시간"
    - button "수면 1분 줄이기": −1분
    - button "수면 1분 늘리기": +1분
    - group: 지금 답하기 어렵다면
  - group "가장 최근의 주 수면의 질은 전반적으로 어떠했나요?":
    - text: 가장 최근의 주 수면의 질은 전반적으로 어떠했나요?
    - button "1"
    - button "2"
    - button "3"
    - button "4"
    - button "5"
    - paragraph: "1: 매우 좋지 않음 · 5: 매우 좋음"
    - group: 지금 답하기 어렵다면
  - button "뒤로"
  - button "다음"
- navigation "배우 하단 메뉴":
  - button "오늘"
  - button "체크"
  - button "변화"
  - button "건강"
  - button "설정"
```

# Test source

```ts
  1   | import { expect, test } from '@playwright/test';
  2   | import { deleteApp, initializeApp } from 'firebase-admin/app';
  3   | import { getAuth } from 'firebase-admin/auth';
  4   | import { getFirestore } from 'firebase-admin/firestore';
  5   | 
  6   | const projectId = 'demo-actorology-step2f';
  7   | const runId = Date.now().toString();
  8   | const uid = `synthetic_daily_check_browser_${runId}`;
  9   | const email = `${uid}@actorology.invalid`;
  10  | const password = 'Synthetic-Browser-Only!';
  11  | const productionId = `synthetic_daily_check_production_${runId}`;
  12  | const otherProductionId = `synthetic_daily_check_other_${runId}`;
  13  | const marker = 'SYNTHETIC_OFFLINE_AREA_MARKER';
  14  | 
  15  | if (process.env.VITEST) {
  16  |   (globalThis as unknown as { test: (name: string, fn: () => void) => void }).test(
  17  |     'Daily Check browser storage runs in its dedicated Playwright harness', () => undefined);
  18  | }
  19  | 
  20  | if (!process.env.VITEST) {
  21  | test('real browser IndexedDB keeps encrypted offline Daily Check through reload and verified sync', async ({ browser }) => {
  22  |   if (process.env.GCLOUD_PROJECT !== projectId ||
  23  |     process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:18080' ||
  24  |     process.env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:19099' ||
  25  |     process.env.ACTOROLOGY_DAILY_CHECK_STORAGE_MODE !== 'LEGACY_COMPAT') {
  26  |     throw new Error('BROWSER_E2E_EMULATOR_ONLY_GUARD_FAILED');
  27  |   }
  28  |   const app = initializeApp({ projectId }, `daily-check-browser-${runId}`);
  29  |   const auth = getAuth(app), db = getFirestore(app);
  30  |   const context = await browser.newContext({ locale: 'ko-KR' });
  31  |   const page = await context.newPage();
  32  |   try {
  33  |     await auth.createUser({ uid, email, password });
  34  |     await db.doc(`users/${uid}`).set({ id: uid, displayName: 'Synthetic Actor', email,
  35  |       role: 'actor', requestedRole: 'actor', status: 'approved',
  36  |       activeProductionId: productionId, productionIds: [productionId, otherProductionId],
  37  |       consentVersion: 'v1', consentAcceptedAt: new Date().toISOString(),
  38  |       privacySettings: { shareDetailedPain: false, shareCoachingMessage: false } });
  39  |     await db.doc(`users/${uid}/consents/v1`).set({ id: 'v1', userId: uid,
  40  |       projectId: productionId, consentType: 'daily_check_privacy', consentVersion: 'v1',
  41  |       accepted: true, acceptedAt: new Date().toISOString() });
  42  |     await db.doc(`productions/${productionId}`).set({ title: 'Synthetic Daily Check Production', status: 'active' });
  43  | 
  44  |     await page.goto('/');
  45  |     await page.getByRole('button', { name: '본인 확인', exact: true }).click();
  46  |     await page.locator('input[type="email"]').fill(email);
  47  |     await page.locator('input[type="password"]').fill(password);
  48  |     await page.getByRole('button', { name: '본인 확인', exact: true }).click();
  49  |     await expect(page).toHaveURL(/\/me\/today/);
  50  |     await page.goto('/me/checkin');
> 51  |     await expect(page.locator('.clinical-checkin-screen')).toBeVisible();
      |                                                            ^ Error: expect(locator).toBeVisible() failed
  52  |     await context.setOffline(true);
  53  |     for (let step = 1; step <= 4; step++) {
  54  |       await expect(page.getByRole('progressbar', { name: `${step} / 6` })).toBeVisible();
  55  |       const heading = page.getByRole('heading', { level: 2 });
  56  |       const currentQuestion = await heading.innerText();
  57  |       await page.getByRole('button', { name: /3\s*보통|3\s*Average/i }).click();
  58  |       await expect(heading).not.toHaveText(currentQuestion);
  59  |     }
  60  |     await expect(page.getByRole('progressbar', { name: '5 / 6' })).toBeVisible();
  61  |     const input = page.getByRole('textbox', { name: /예시에 없는 부위|Not listed above/i });
  62  |     await input.fill(marker);
  63  |     await input.press('Enter');
  64  |     await expect(page.getByRole('progressbar', { name: '6 / 6' })).toBeVisible();
  65  |     await page.getByRole('button', { name: /3\s*보통|3\s*Average/i }).click();
  66  |     await page.getByRole('button', { name: /체크 완료·저장|Complete & save/i }).click();
  67  |     await expect(page.getByRole('heading', { name: '기기에 안전하게 저장했습니다' })).toBeVisible();
  68  |     expect((await db.collection('checkins').where('userId', '==', uid).get()).size).toBe(0);
  69  | 
  70  |     const stored = await page.evaluate(async (sentinel) => {
  71  |       const request = indexedDB.open('actorology-secure-queue');
  72  |       const database = await new Promise<IDBDatabase>((resolve, reject) => {
  73  |         request.onsuccess = () => resolve(request.result);
  74  |         request.onerror = () => reject(request.error);
  75  |       });
  76  |       const rows = await new Promise<Array<Record<string, unknown>>>((resolve, reject) => {
  77  |         const transaction = database.transaction('queue', 'readonly');
  78  |         const read = transaction.objectStore('queue').getAll();
  79  |         read.onsuccess = () => resolve(read.result as Array<Record<string, unknown>>);
  80  |         read.onerror = () => reject(read.error);
  81  |       });
  82  |       database.close();
  83  |       const row = rows[0];
  84  |       return { count: rows.length, hasCiphertext: row?.ciphertext instanceof ArrayBuffer,
  85  |         plaintextInCiphertext: row?.ciphertext instanceof ArrayBuffer &&
  86  |           new TextDecoder().decode(row.ciphertext).includes(sentinel),
  87  |         hasPlaintextProperty: Object.keys(row ?? {}).some((key) => /answers|focusArea|payload/i.test(key)),
  88  |         plaintextInLocalStorage: Object.values(localStorage).some((value) => String(value).includes(sentinel)),
  89  |         plaintextInSessionStorage: Object.values(sessionStorage).some((value) => String(value).includes(sentinel)),
  90  |         plaintextInStoredMetadata: JSON.stringify({ ...row, ciphertext: undefined, iv: undefined }).includes(sentinel) };
  91  |     }, marker);
  92  |     expect(stored).toEqual({ count: 1, hasCiphertext: true, plaintextInCiphertext: false,
  93  |       hasPlaintextProperty: false,
  94  |       plaintextInLocalStorage: false, plaintextInSessionStorage: false,
  95  |       plaintextInStoredMetadata: false });
  96  | 
  97  |     await page.route('**/me/daily-check', (route) => route.abort());
  98  |     await context.setOffline(false);
  99  |     await page.reload();
  100 |     await expect(page).toHaveURL(/\/me\//);
  101 |     const restored = await page.evaluate(async (actorId) => {
  102 |       const { loadEncryptedQueue } = await import('/src/utils/encryptedQueueStorage.ts');
  103 |       const items = await loadEncryptedQueue(actorId);
  104 |       return { count: items.length, matches: items[0]?.payload.answers &&
  105 |         (items[0].payload.answers as { focusArea?: string }).focusArea === 'SYNTHETIC_OFFLINE_AREA_MARKER' };
  106 |     }, uid);
  107 |     expect(restored).toEqual({ count: 1, matches: true });
  108 | 
  109 |     await expect.poll(async () => page.evaluate(async (actorId) => {
  110 |       const { useAuthStore } = await import('/src/stores/useAuthStore.ts');
  111 |       const state = useAuthStore.getState();
  112 |       return state.user?.uid === actorId && state.profile?.role === 'actor' && !state.isLocked;
  113 |     }, uid)).toBe(true);
  114 | 
  115 |     await page.unroute('**/me/daily-check');
  116 |     const postStatuses: number[] = [];
  117 |     page.on('response', (response) => {
  118 |       if (response.url().includes('/me/daily-check') && response.request().method() === 'POST') {
  119 |         postStatuses.push(response.status());
  120 |       }
  121 |     });
  122 |     await page.evaluate(async () => {
  123 |       const { useOfflineQueueStore } = await import('/src/stores/useOfflineQueueStore.ts');
  124 |       await useOfflineQueueStore.getState().flushQueue();
  125 |     });
  126 |     expect(postStatuses, 'queued sync must issue a Daily Check POST').not.toEqual([]);
  127 |     expect(postStatuses).toContain(200);
  128 |     await expect.poll(async () => (await db.collection('checkins').where('userId', '==', uid).get()).size).toBe(1);
  129 |     const acceptedDate = new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
  130 |     const completion = await page.evaluate(async ({ actorId, project, date }) => {
  131 |       const { useOfflineQueueStore } = await import('/src/stores/useOfflineQueueStore.ts');
  132 |       const { getTodayMetricsCache } = await import('/src/utils/storage.ts');
  133 |       return { pending: useOfflineQueueStore.getState().pendingCount,
  134 |         cached: getTodayMetricsCache({ uid: actorId, productionId: project, dateKey: date }) !== null };
  135 |     }, { actorId: uid, project: productionId, date: acceptedDate });
  136 |     expect(completion).toEqual({ pending: 0, cached: true });
  137 | 
  138 |     await page.evaluate(async ({ actorId, project, date }) => {
  139 |       const { useOfflineQueueStore } = await import('/src/stores/useOfflineQueueStore.ts');
  140 |       await useOfflineQueueStore.getState().enqueue({ userId: actorId, productionId: project, date,
  141 |         answers: { perceivedRecovery: 4, fatigue: 2, mentalTension: 2, energyLevel: 4,
  142 |           focusArea: 'General', sceneDemand: 2 } });
  143 |     }, { actorId: uid, project: otherProductionId, date: acceptedDate });
  144 |     await page.route('**/me/daily-check', (route) => route.fulfill({ status: 200,
  145 |       contentType: 'application/json', body: JSON.stringify({ success: true, userId: uid,
  146 |         productionId, date: acceptedDate, metrics: { date: acceptedDate } }) }));
  147 |     await page.evaluate(async () => {
  148 |       const { useOfflineQueueStore } = await import('/src/stores/useOfflineQueueStore.ts');
  149 |       await useOfflineQueueStore.getState().flushQueue();
  150 |     });
  151 |     const mismatch = await page.evaluate(async ({ actorId, project, date }) => {
```