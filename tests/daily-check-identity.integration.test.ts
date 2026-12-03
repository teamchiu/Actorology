import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, query, where, setDoc } from 'firebase/firestore';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dailyCheckId, selectDailyCheck } from '../functions/src/dailyCheckIdentity';
import { localDateStr } from '../functions/src/helpers';

const projectId = 'demo-actorology-step2f';
const enabled = process.env.FIRESTORE_EMULATOR_HOST === '127.0.0.1:18080' &&
  process.env.FIREBASE_AUTH_EMULATOR_HOST === '127.0.0.1:19099' && process.env.GCLOUD_PROJECT === projectId &&
  process.env.ACTOROLOGY_DAILY_CHECK_STORAGE_MODE === 'SCOPED_DC2';
const A = 'demo_project_alpha', B = 'demo_project_beta';
const api = `http://127.0.0.1:15001/${projectId}/asia-northeast3/api`;
const date = () => localDateStr();
const answers = { perceivedRecovery: 4, fatigue: 2, mentalTension: 2, energyLevel: 4, focusArea: 'General', sceneDemand: 2 };
const canonical = () => ({ kind: 'CLIENT_SUBMISSION', contractId: 'ACRDC-001', contractVersion: 'ACRDC-0.1-DRAFT',
  registryVersion: 'AMR-1.0-DRAFT', submissionId: 'synthetic_submission_001', requestedProjectId: A,
  productionDayKey: date(), questionnaireVersion: 'ASDC-Q-0.1', idempotencyKey: 'synthetic-identity-0000001',
  clientSubmittedAt: new Date().toISOString(), responses: [{ questionId: 'ASDC-SLP-01', fieldName: 'sleep_duration_min', responseState: 'ANSWERED', value: 480 }] });

describe.skipIf(!enabled)('REAL Functions + Firestore scoped identity integration', () => {
  let app: ReturnType<typeof initializeApp>;
  let db: ReturnType<typeof getFirestore>;
  let rules: Awaited<ReturnType<typeof initializeTestEnvironment>>;
  let sequence = 0;
  beforeAll(async () => {
    app = initializeApp({ projectId }, 'daily-check-integration');
    db = getFirestore(app);
    rules = await initializeTestEnvironment({ projectId, firestore: { host: '127.0.0.1', port: 18080, rules: readFileSync('firestore.rules', 'utf8') } });
  });
  afterAll(async () => { await rules?.cleanup(); if (app) await deleteApp(app); });
  async function actor() {
    const uid = `synthetic_identity_${Date.now()}_${sequence++}`;
    const email = `${uid}@actorology.invalid`, password = 'Synthetic-Identity-Only!';
    await getAuth(app).createUser({ uid, email, password });
    await db.doc(`users/${uid}`).set({ role: 'actor', status: 'approved', productionIds: [A, B], activeProductionId: A });
    await db.doc(`users/${uid}/consents/v1`).set({ accepted: true, acceptedAt: new Date().toISOString(), consentType: 'daily_check_privacy', consentVersion: 'v1' });
    const result = await fetch('http://127.0.0.1:19099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=synthetic', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, returnSecureToken: true }),
    });
    const auth = await result.json();
    if (!result.ok || !auth.idToken) throw new Error('EMULATOR_AUTH_FAILED');
    return { uid, token: auth.idToken as string };
  }
  async function post(user: Awaited<ReturnType<typeof actor>>, productionId = A, extra = {}) {
    const response = await fetch(`${api}/me/daily-check`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` },
      body: JSON.stringify({ productionId, date: '1999-01-01', answers,
        clientCapability: 'daily_check_scoped_identity_v1', ...extra }), signal: AbortSignal.timeout(55000) });
    return { status: response.status, body: await response.json() };
  }
  const records = (uid: string) => db.collection('checkins').where('userId', '==', uid).get();
  const candidates = (uid: string) => db.collection('__emulator_canonical_daily_checks').where('authenticatedActorId', '==', uid).get();
  const legacy = (uid: string, productionId: string, overrides = {}) => ({ userId: uid, productionId, date: date(), metrics: { date: date(), readiness: 17 }, ...overrides });

  it('A/H: 20 concurrent HTTP submissions, one authoritative and one canonical record', async () => {
    const user = await actor();
    const submission = canonical();
    const results = await Promise.all(Array.from({ length: 20 }, () => post(user, A, { canonicalSubmission: submission })));
    const accepted = results.filter((r) => r.status === 200);
    expect(accepted.length).toBeGreaterThan(0);
    expect(results.every((r) => [200, 429].includes(r.status))).toBe(true);
    const stored = await records(user.uid);
    expect(stored.size).toBe(1);
    expect(stored.docs[0].id).toBe(dailyCheckId(user.uid, A, date()));
    expect(stored.docs[0].data()).toMatchObject({ userId: user.uid, productionId: A, date: date() });
    for (const r of accepted) expect(r.body).toMatchObject({ success: true, userId: user.uid, productionId: A, date: date(), metrics: { date: date() } });
    const candidate = await candidates(user.uid);
    expect(candidate.size).toBe(1);
    expect(stored.docs[0].createTime.toMillis()).toBeLessThanOrEqual(candidate.docs[0].createTime.toMillis());
    const outcome = { requests: 20, accepted: accepted.length, outcomes: results.map((r) => r.status),
      authoritative: stored.size, canonical: candidate.size, ids: stored.docs.map((d) => d.id) };
    if (process.env.DAILY_CHECK_RESULT_PATH) writeFileSync(process.env.DAILY_CHECK_RESULT_PATH, JSON.stringify(outcome));
    console.log('CONCURRENT_HTTP', JSON.stringify(outcome));
  });
  it('actor route limiter returns sterile 429 before authoritative or canonical creation', async () => {
    const user = await actor();
    const key = createHash('sha256').update(`daily_check_actor:${user.uid}`).digest('hex').slice(0, 40);
    await db.doc(`_rate_limits/daily_check_actor_${key}`).set({ windowStart: Date.now(), count: 12, lockedUntil: 0 });
    const result = await post(user, A, { canonicalSubmission: canonical() });
    expect(result).toMatchObject({ status: 429, body: { error_code: '429', message: 'TOO_MANY_REQUESTS' } });
    expect((await records(user.uid)).size).toBe(0);
    expect((await candidates(user.uid)).size).toBe(0);
    expect(result.body).not.toHaveProperty('metrics');
  });
  it('B: concurrent A/B submissions remain separate', async () => {
    const user = await actor();
    const results = await Promise.all([post(user, A), post(user, B, { answers: { ...answers, energyLevel: 1 } })]);
    expect(results.map((r) => r.status)).toEqual([200, 200]);
    expect(results[0].body.metrics).not.toEqual(results[1].body.metrics);
    expect((await records(user.uid)).docs.map((d) => d.id).sort()).toEqual([dailyCheckId(user.uid, A, date()), dailyCheckId(user.uid, B, date())].sort());
  });
  it('rejects a stale old client after dc2 creation without a legacy duplicate or candidate', async () => {
    const user = await actor();
    expect((await post(user, A)).status).toBe(200);
    const candidatesBefore = (await candidates(user.uid)).size;
    const old = await post(user, A, { clientCapability: undefined, canonicalSubmission: canonical() });
    expect(old).toMatchObject({ status: 503, body: { error_code: 'CLIENT_UPGRADE_REQUIRED' } });
    expect((await records(user.uid)).docs.map((snap) => snap.id)).toEqual([dailyCheckId(user.uid, A, date())]);
    expect((await db.doc(`checkins/${user.uid}_${date()}`).get()).exists).toBe(false);
    expect((await candidates(user.uid)).size).toBe(candidatesBefore);
  });
  it('reproduces the old-client cache-miss lookup on a dc2-only record', async () => {
    const user = await actor(), day = date();
    expect((await post(user)).status).toBe(200);
    const oldClient = rules.authenticatedContext(user.uid).firestore();
    const oldLookup = await assertSucceeds(getDocs(query(collection(oldClient, 'checkins'),
      where('userId', '==', user.uid), where('productionId', '==', A), where('date', '==', day))));
    expect(oldLookup.size).toBe(1);
    // A legacy direct GET of the absent document is Rules-denied; the old UI
    // catches that failure and, without local cache, returns to data entry.
    await assertFails(getDoc(doc(oldClient, 'checkins', `${user.uid}_${day}`)));
  });
  it('C: matching legacy reused unchanged, no scoped duplicate', async () => {
    const user = await actor(), original = legacy(user.uid, A);
    const ref = db.doc(`checkins/${user.uid}_${date()}`); await ref.create(original);
    const before = await ref.get();
    expect((await post(user)).body).toMatchObject({ existing: true, metrics: original.metrics });
    expect((await records(user.uid)).size).toBe(1);
    expect((await ref.get()).updateTime).toEqual(before.updateTime);
  });
  it('D: other-production legacy untouched; scoped B created', async () => {
    const user = await actor(), ref = db.doc(`checkins/${user.uid}_${date()}`);
    await ref.create(legacy(user.uid, A)); const before = await ref.get();
    expect((await post(user, B)).body).toMatchObject({ existing: false, productionId: B });
    expect((await records(user.uid)).size).toBe(2);
    expect((await ref.get()).data()).toEqual(before.data());
    expect((await ref.get()).updateTime).toEqual(before.updateTime);
  });
  it.each(['userId', 'date'])('E/H: corrupt legacy %s is rejected with zero canonical writes', async (field) => {
    const user = await actor(), ref = db.doc(`checkins/${user.uid}_${date()}`);
    await ref.create(legacy(user.uid, A, { [field]: 'wrong' })); const before = await ref.get();
    expect((await post(user, A, { canonicalSubmission: canonical() })).status).toBeGreaterThanOrEqual(400);
    expect((await candidates(user.uid)).size).toBe(0);
    expect((await db.doc(`checkins/${dailyCheckId(user.uid, A, date())}`).get()).exists).toBe(false);
    expect((await ref.get()).updateTime).toEqual(before.updateTime);
  });
  it('H: invalid answers cannot create authoritative or canonical record', async () => {
    const user = await actor();
    expect((await post(user, A, { answers: {}, canonicalSubmission: canonical() })).status).toBeGreaterThanOrEqual(400);
    expect((await records(user.uid)).size).toBe(0); expect((await candidates(user.uid)).size).toBe(0);
  });
  it('F/G: real transactions preserve encoded identities and server KST boundary keys', async () => {
    const before = localDateStr(new Date('2026-09-20T14:59:59Z'));
    const after = localDateStr(new Date('2026-09-20T15:00:00Z'));
    expect([before, after]).toEqual(['2026-09-20', '2026-09-21']);
    const pairs = [['a:b', 'c'], ['a', 'b:c'], ['a/b', '% 한글'], ['a%2Fb', '% 한글'], ['a b', '작품/:%']];
    const ids = pairs.flatMap(([uid, productionId]) => [before, after].map((day) => dailyCheckId(uid, productionId, day)));
    expect(new Set(ids).size).toBe(10);
    for (const id of ids) await db.runTransaction(async (tx) => { const ref = db.collection('synthetic_encoding').doc(id); await tx.get(ref); tx.create(ref, { synthetic: true }); });
    expect((await db.collection('synthetic_encoding').get()).size).toBe(10);
  });
  it('real Firestore transaction contention: 20 retries use one scoped record', async () => {
    const uid = `synthetic_tx_${Date.now()}`, day = date();
    const scoped = db.doc(`checkins/${dailyCheckId(uid, A, day)}`), old = db.doc(`checkins/${uid}_${day}`);
    let attempts = 0;
    await Promise.all(Array.from({ length: 20 }, () => db.runTransaction(async (tx) => {
      attempts++;
      const [s, l] = await Promise.all([tx.get(scoped), tx.get(old)]);
      if (!selectDailyCheck(s.data(), l.data(), uid, A, day)) tx.create(scoped, legacy(uid, A));
    }, { maxAttempts: 20 })));
    expect((await records(uid)).size).toBe(1);
    console.log('FIRESTORE_TRANSACTIONS', JSON.stringify({ callers: 20, callbackAttempts: attempts, records: 1 }));
  });
  it('growth mission recognizes a new scoped Daily Check', async () => {
    const user = await actor(); expect((await post(user)).status).toBe(200);
    const response = await fetch(`${api}/me/growth/mission`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` }, body: JSON.stringify({ missionId: 'hydrate' }) });
    expect(response.status).toBe(200);
  });
  it('Rules: actual today query allowed; cross-actor/project/production/raw writes denied', async () => {
    const uid = 'synthetic_rules_actor';
    await db.doc(`users/${uid}`).set({ role: 'actor', status: 'approved', productionIds: [A] });
    await db.doc('users/synthetic_rules_production').set({ role: 'production', status: 'approved', productionIds: [A] });
    const own = dailyCheckId(uid, A, date()), forbidden = dailyCheckId(uid, B, date()), other = dailyCheckId('other', A, date());
    await db.doc(`checkins/${own}`).set(legacy(uid, A));
    await db.doc(`checkins/${forbidden}`).set(legacy(uid, B));
    await db.doc(`checkins/${other}`).set(legacy('other', A));
    const client = rules.authenticatedContext(uid).firestore();
    await assertSucceeds(getDocs(query(collection(client, 'checkins'), where('userId', '==', uid), where('productionId', '==', A), where('date', '==', date()))));
    await assertFails(getDoc(doc(client, 'checkins', forbidden)));
    await assertFails(getDoc(doc(client, 'checkins', other)));
    await assertFails(setDoc(doc(client, 'checkins', own), legacy(uid, A)));
    await assertFails(setDoc(doc(client, 'checkins', dailyCheckId(uid, A, '2020-01-01')), legacy(uid, A)));
    await assertFails(getDoc(doc(rules.authenticatedContext('synthetic_rules_production').firestore(), 'checkins', own)));
  });
});
