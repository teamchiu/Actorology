import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { dailyCheckId } from '../functions/src/dailyCheckIdentity';
import { localDateStr } from '../functions/src/helpers';

const projectId = 'demo-actorology-step2f';
const enabled = process.env.GCLOUD_PROJECT === projectId &&
  process.env.FIRESTORE_EMULATOR_HOST === '127.0.0.1:18080' &&
  process.env.FIREBASE_AUTH_EMULATOR_HOST === '127.0.0.1:19099' &&
  process.env.ACTOROLOGY_DAILY_CHECK_STORAGE_MODE === 'ROLLING_COMPAT';
const api = `http://127.0.0.1:15001/${projectId}/asia-northeast3/api`;
const A = 'synthetic_rolling_alpha', B = 'synthetic_rolling_beta';
const answers = { perceivedRecovery: 4, fatigue: 2, mentalTension: 2,
  energyLevel: 4, focusArea: 'General', sceneDemand: 2 };
const capability = 'daily_check_scoped_identity_v1';

describe.skipIf(!enabled)('REAL rolling Daily Check server decision table', () => {
  let app: ReturnType<typeof initializeApp>;
  let db: ReturnType<typeof getFirestore>;
  let sequence = 0;
  beforeAll(() => { app = initializeApp({ projectId }, 'daily-check-rolling-integration'); db = getFirestore(app); });
  afterAll(async () => { if (app) await deleteApp(app); });
  async function actor() {
    const uid = `synthetic_rolling_${Date.now()}_${sequence++}`;
    const email = `${uid}@actorology.invalid`, password = 'Synthetic-Rolling-Only!';
    await getAuth(app).createUser({ uid, email, password });
    await db.doc(`users/${uid}`).set({ role: 'actor', status: 'approved', productionIds: [A, B], activeProductionId: A });
    await db.doc(`users/${uid}/consents/v1`).set({ accepted: true, acceptedAt: new Date().toISOString(),
      consentType: 'daily_check_privacy', consentVersion: 'v1' });
    const response = await fetch('http://127.0.0.1:19099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=synthetic', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    });
    const auth = await response.json();
    if (!response.ok || !auth.idToken) throw new Error('EMULATOR_AUTH_FAILED');
    return { uid, token: auth.idToken as string };
  }
  async function post(user: Awaited<ReturnType<typeof actor>>, productionId: string, capable: boolean, extra = {}) {
    const response = await fetch(`${api}/me/daily-check`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` },
      body: JSON.stringify({ productionId, date: '1999-01-01', answers,
        ...(capable ? { clientCapability: capability } : {}), ...extra }),
      signal: AbortSignal.timeout(55000) });
    return { status: response.status, body: await response.json() };
  }
  const checkins = (uid: string) => db.collection('checkins').where('userId', '==', uid).get();
  const candidates = (uid: string) => db.collection('__emulator_canonical_daily_checks').where('authenticatedActorId', '==', uid).get();
  async function mission(user: Awaited<ReturnType<typeof actor>>, productionId?: string) {
    const response = await fetch(`${api}/me/growth/mission`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` },
      body: JSON.stringify({ missionId: 'hydrate', ...(productionId ? { productionId } : {}) }) });
    return { status: response.status, body: await response.json() };
  }

  it('new dc2 then old submission rejects before creating an invisible legacy duplicate', async () => {
    const user = await actor(), date = localDateStr();
    expect((await post(user, A, true)).status).toBe(200);
    const before = (await candidates(user.uid)).size;
    const old = await post(user, A, false, { canonicalSubmission: { kind: 'CLIENT_SUBMISSION' } });
    expect(old).toMatchObject({ status: 503, body: { error_code: 'CLIENT_UPGRADE_REQUIRED' } });
    expect((await checkins(user.uid)).docs.map((doc) => doc.id)).toEqual([dailyCheckId(user.uid, A, date)]);
    expect((await db.doc(`checkins/${user.uid}_${date}`).get()).exists).toBe(false);
    expect((await candidates(user.uid)).size).toBe(before);
  });

  it('old P1 then new P1 reuses legacy; new P2 creates distinct dc2; old P2 fails safely', async () => {
    const user = await actor(), date = localDateStr();
    const first = await post(user, A, false);
    expect(first).toMatchObject({ status: 200, body: { existing: false, productionId: A } });
    const legacyRef = db.doc(`checkins/${user.uid}_${date}`), legacyBefore = await legacyRef.get();
    const same = await post(user, A, true);
    expect(same).toMatchObject({ status: 200, body: { existing: true, productionId: A } });
    expect((await db.doc(`checkins/${dailyCheckId(user.uid, A, date)}`).get()).exists).toBe(false);
    const second = await post(user, B, true);
    expect(second).toMatchObject({ status: 200, body: { existing: false, productionId: B } });
    expect((await legacyRef.get()).updateTime).toEqual(legacyBefore.updateTime);
    const oldSecond = await post(user, B, false);
    expect(oldSecond).toMatchObject({ status: 503, body: { error_code: 'CLIENT_UPGRADE_REQUIRED' } });
    expect((await checkins(user.uid)).docs.map((doc) => doc.id).sort()).toEqual(
      [`${user.uid}_${date}`, dailyCheckId(user.uid, B, date)].sort());
  });

  it('rejects corrupt legacy identity without a canonical candidate or replacement', async () => {
    const user = await actor(), date = localDateStr();
    const ref = db.doc(`checkins/${user.uid}_${date}`);
    await ref.create({ userId: 'synthetic_other', productionId: A, date,
      metrics: { date }, answers });
    const before = await ref.get();
    const result = await post(user, B, true, { canonicalSubmission: { kind: 'CLIENT_SUBMISSION' } });
    expect(result.status).toBeGreaterThanOrEqual(400);
    expect((await ref.get()).updateTime).toEqual(before.updateTime);
    expect((await checkins(user.uid)).size).toBe(0);
    expect((await candidates(user.uid)).size).toBe(0);
  });

  it('a body storage-mode spoof cannot choose the authoritative format', async () => {
    const user = await actor(), date = localDateStr();
    expect((await post(user, A, false, { storageMode: 'SCOPED_DC2' })).status).toBe(200);
    expect((await db.doc(`checkins/${user.uid}_${date}`).get()).exists).toBe(true);
    expect((await db.doc(`checkins/${dailyCheckId(user.uid, A, date)}`).get()).exists).toBe(false);
  });

  it('concurrent old/new requests serialize to one logical authoritative record', async () => {
    const user = await actor(), date = localDateStr();
    const results = await Promise.all(Array.from({ length: 20 }, (_, i) => post(user, A, i % 2 === 0)));
    expect(results.every((result) => result.status === 200 ||
      (result.status === 503 && result.body.error_code === 'CLIENT_UPGRADE_REQUIRED'))).toBe(true);
    expect(results.filter((result) => result.status === 200).length).toBeGreaterThan(0);
    const stored = await checkins(user.uid);
    expect(stored.size).toBe(1);
    expect([`${user.uid}_${date}`, dailyCheckId(user.uid, A, date)]).toContain(stored.docs[0].id);
    expect(stored.docs[0].data().productionId).toBe(A);
  });

  it('growth mission requires a Daily Check in the selected production across mixed formats', async () => {
    const user = await actor();
    expect((await post(user, A, false)).status).toBe(200);
    expect((await mission(user, B)).status).toBe(409);
    expect((await mission(user)).status).toBe(200); // old client uses verified active production A
    expect((await post(user, B, true)).status).toBe(200);
    expect((await mission(user, B)).status).toBe(200);
  });
});
