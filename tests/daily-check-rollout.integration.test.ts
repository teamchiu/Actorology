import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { initializeTestEnvironment, assertSucceeds } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { readFileSync } from 'node:fs';
import { dailyCheckId } from '../functions/src/dailyCheckIdentity';
import { localDateStr } from '../functions/src/helpers';

const projectId = 'demo-actorology-step2f';
const enabled = process.env.GCLOUD_PROJECT === projectId &&
  process.env.FIRESTORE_EMULATOR_HOST === '127.0.0.1:18080' &&
  process.env.FIREBASE_AUTH_EMULATOR_HOST === '127.0.0.1:19099' &&
  process.env.ACTOROLOGY_DAILY_CHECK_STORAGE_MODE === 'LEGACY_COMPAT';
const A = 'demo_project_alpha', B = 'demo_project_beta';
const api = `http://127.0.0.1:15001/${projectId}/asia-northeast3/api`;
const answers = { perceivedRecovery: 4, fatigue: 2, mentalTension: 2, energyLevel: 4,
  focusArea: 'General', sceneDemand: 2 };

describe.skipIf(!enabled)('REAL compatibility-server rollout contract', () => {
  let app: ReturnType<typeof initializeApp>;
  let db: ReturnType<typeof getFirestore>;
  let rules: Awaited<ReturnType<typeof initializeTestEnvironment>>;
  let sequence = 0;
  beforeAll(async () => {
    app = initializeApp({ projectId }, 'daily-check-compat-integration');
    db = getFirestore(app);
    rules = await initializeTestEnvironment({ projectId, firestore: {
      host: '127.0.0.1', port: 18080, rules: readFileSync('firestore.rules', 'utf8'),
    } });
  });
  afterAll(async () => { await rules?.cleanup(); if (app) await deleteApp(app); });
  async function actor() {
    const uid = `synthetic_compat_${Date.now()}_${sequence++}`;
    const email = `${uid}@actorology.invalid`, password = 'Synthetic-Compat-Only!';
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
  async function post(user: Awaited<ReturnType<typeof actor>>, productionId = A, extra = {}) {
    const response = await fetch(`${api}/me/daily-check`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` },
      body: JSON.stringify({ productionId, date: '1999-01-01', answers, ...extra }),
      signal: AbortSignal.timeout(55000) });
    return { status: response.status, body: await response.json() };
  }
  const records = (uid: string) => db.collection('checkins').where('userId', '==', uid).get();

  it('Phase A preserves old-client cache-miss lookup and provides the strict-client response contract', async () => {
    const user = await actor(), date = localDateStr();
    const result = await post(user);
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({ success: true, existing: false, userId: user.uid,
      productionId: A, date, metrics: { date } });
    const oldClient = rules.authenticatedContext(user.uid).firestore();
    const oldLookup = await assertSucceeds(getDoc(doc(oldClient, 'checkins', `${user.uid}_${date}`)));
    expect(oldLookup.exists()).toBe(true);
    const newLookup = await assertSucceeds(getDocs(query(collection(oldClient, 'checkins'),
      where('userId', '==', user.uid), where('productionId', '==', A), where('date', '==', date))));
    expect(newLookup.size).toBe(1);
    expect((await post(user)).body).toMatchObject({ success: true, existing: true,
      userId: user.uid, productionId: A, date });
    expect((await records(user.uid)).size).toBe(1);
    expect((await db.doc(`checkins/${dailyCheckId(user.uid, A, date)}`).get()).exists).toBe(false);
  });

  it('client cannot select dc2 storage mode', async () => {
    const user = await actor(), date = localDateStr();
    expect((await post(user, A, { storageMode: 'SCOPED_DC2', clientCapability: 'daily_check_scoped_identity_v1' })).status).toBe(200);
    expect((await db.doc(`checkins/${user.uid}_${date}`).get()).exists).toBe(true);
    expect((await db.doc(`checkins/${dailyCheckId(user.uid, A, date)}`).get()).exists).toBe(false);
  });

  it('cross-production legacy collision fails explicitly without misattribution or canonical write', async () => {
    const user = await actor(), date = localDateStr();
    expect((await post(user, A)).status).toBe(200);
    const legacyRef = db.doc(`checkins/${user.uid}_${date}`), before = await legacyRef.get();
    const result = await post(user, B, { canonicalSubmission: { kind: 'CLIENT_SUBMISSION' } });
    expect(result).toMatchObject({ status: 503, body: { error_code: 'CLIENT_UPGRADE_REQUIRED' } });
    const bridge = await post(user, B, { clientCapability: 'daily_check_scoped_identity_v1' });
    expect(bridge).toMatchObject({ status: 422, body: { error_code: 'DAILY_CHECK_LEGACY_IDENTITY_CONFLICT' } });
    expect((await legacyRef.get()).updateTime).toEqual(before.updateTime);
    expect((await records(user.uid)).size).toBe(1);
    expect((await db.collection('__emulator_canonical_daily_checks')
      .where('authenticatedActorId', '==', user.uid).get()).size).toBe(0);
  });

  it('20 concurrent compatibility submissions produce one legacy authoritative record', async () => {
    const user = await actor(), date = localDateStr();
    const results = await Promise.all(Array.from({ length: 20 }, () => post(user)));
    expect(results.some((result) => result.status === 200)).toBe(true);
    expect(results.every((result) => [200, 429].includes(result.status))).toBe(true);
    expect((await records(user.uid)).docs.map((snapshot) => snapshot.id)).toEqual([`${user.uid}_${date}`]);
  });

  it('growth mission accepts the compatibility authoritative record', async () => {
    const user = await actor();
    expect((await post(user)).status).toBe(200);
    const response = await fetch(`${api}/me/growth/mission`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` },
      body: JSON.stringify({ missionId: 'hydrate' }) });
    expect(response.status).toBe(200);
  });
});
