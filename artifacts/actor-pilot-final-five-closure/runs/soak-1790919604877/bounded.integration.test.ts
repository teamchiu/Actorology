import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { localDateStr } from 'C:/Users/강민균/Desktop/Actorology/functions/src/helpers';
import { dailyCheckId } from 'C:/Users/강민균/Desktop/Actorology/functions/src/dailyCheckIdentity';

const projectId = 'demo-actorology-step2f';
const mode = process.env.ACTOROLOGY_DAILY_CHECK_STORAGE_MODE;
const enabled = process.env.GCLOUD_PROJECT === projectId && process.env.FIRESTORE_EMULATOR_HOST === '127.0.0.1:18080' &&
  process.env.FIREBASE_AUTH_EMULATOR_HOST === '127.0.0.1:19099' &&
  process.env.ACTOROLOGY_DAILY_CHECK_RATE_LIMIT_MODE === 'PILOT_IDEMPOTENT_ONLY';
const api = `http://127.0.0.1:15001/${projectId}/asia-northeast3/api`;
const A = 'synthetic_pilot_limiter_alpha', B = 'synthetic_pilot_limiter_beta';
const answers = { sleep_duration_min: { responseState: 'ANSWERED', value: 487 },
  sleep_quality: { responseState: 'ANSWERED', value: 4 }, fatigue_current: { responseState: 'ANSWERED', value: 2 },
  physical_discomfort_current: { responseState: 'ANSWERED', value: 1 }, shooting_related_burden: { responseState: 'ANSWERED', value: 2 },
  global_condition_anchor: { responseState: 'ANSWERED', value: 7 }, support_request_status: { responseState: 'ANSWERED', value: 'NO' },
  body_region_events: { responseState: 'MISSING', missingCode: 'DC_DECLINED' },
  preferred_support_timing: { responseState: 'MISSING', missingCode: 'NA_NOT_APPLICABLE' },
  support_request_note: { responseState: 'MISSING', missingCode: 'NA_NOT_APPLICABLE' } };
type Actor = { uid: string; token: string };
type Outcome = { ordinal: number; elapsedMs: number; status: number | null; timeout: boolean; code?: string; body?: Record<string, unknown> };
const evidence: Record<string, unknown>[] = [];
describe.skipIf(!enabled)('REAL_EMULATOR Pilot Daily Check limiter correction', () => {
  let app: ReturnType<typeof initializeApp>, db: ReturnType<typeof getFirestore>, sequence = 0;
  beforeAll(() => { app = initializeApp({ projectId }, `pilot-limiter-${Date.now()}`); db = getFirestore(app); });
  afterAll(async () => {
    if (process.env.PILOT_LIMITER_RESULT_PATH) writeFileSync(process.env.PILOT_LIMITER_RESULT_PATH,
      JSON.stringify({ evidenceClass: 'REAL_EMULATOR_HTTP', storageMode: mode, rateLimitMode: 'PILOT_IDEMPOTENT_ONLY',
        clientTimeoutMs: 55000, testTimeoutMs: 60000, records: evidence }, null, 2));
    if (app) await deleteApp(app);
  });
  async function actor(overrides = {}) {
    const uid = `synthetic_pilot_limiter_${Date.now()}_${sequence++}`;
    const email = `${uid}@actorology.invalid`, password = 'Synthetic-Pilot-Limiter-Only!';
    await getAuth(app).createUser({ uid, email, password });
    await db.doc(`users/${uid}`).set({ role: 'actor', status: 'approved', productionIds: [A, B], activeProductionId: A, ...overrides });
    await db.doc(`users/${uid}/consents/v1`).set({ accepted: true, consentVersion: 'v1', consentType: 'daily_check_privacy', acceptedAt: new Date().toISOString() });
    const response = await fetch('http://127.0.0.1:19099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=synthetic', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, returnSecureToken: true }) });
    const auth = await response.json(); if (!response.ok || !auth.idToken) throw Error('SYNTHETIC_AUTH_FAILED');
    return { uid, token: auth.idToken as string };
  }
  function canonical(user: Actor, productionId: string) {
    return { kind: 'CLIENT_SUBMISSION', contractId: 'ACRDC-001', contractVersion: 'ACRDC-0.1-DRAFT', registryVersion: 'AMR-1.0-DRAFT',
      submissionId: `synthetic-${user.uid}-${productionId}`, idempotencyKey: `synthetic-${user.uid}-${productionId}`,
      requestedProjectId: productionId, productionDayKey: localDateStr(), questionnaireVersion: 'ASDC-Q-0.1',
      clientSubmittedAt: '2026-01-01T00:00:00.000Z', responses: [{ questionId: 'ASDC-SLP-01', fieldName: 'sleep_duration_min', responseState: 'ANSWERED', value: 487 }] };
  }
  async function post(user: Actor, productionId = A, extra = {}, ordinal = 0): Promise<Outcome> {
    const started = performance.now();
    try {
      const response = await fetch(`${api}/me/daily-check`, { method: 'POST', headers: { 'Content-Type': 'application/json',
        ...(user.token ? { Authorization: `Bearer ${user.token}` } : {}) }, body: JSON.stringify({ productionId, date: '1999-01-01',
        questionnaireVersion: 'ASDC_MORNING_V1', answers, clientCapability: 'daily_check_scoped_identity_v1',
        canonicalSubmission: canonical(user, productionId), ...extra }), signal: AbortSignal.timeout(55000) });
      const body = await response.json();
      return { ordinal, elapsedMs: Math.round(performance.now() - started), status: response.status, timeout: false, code: body.error_code, body };
    } catch (error) {
      return { ordinal, elapsedMs: Math.round(performance.now() - started), status: null,
        timeout: error instanceof Error && /Timeout|Abort/.test(error.name), code: error instanceof Error ? error.name : 'UNKNOWN' };
    }
  }
  const records = (uid: string) => db.collection('checkins').where('userId', '==', uid).get();
  const candidates = (uid: string) => db.collection('__emulator_canonical_daily_checks').where('authenticatedActorId', '==', uid).get();
  const limiterRef = (uid: string) => db.doc(`_rate_limits/daily_check_actor_${createHash('sha256').update(`daily_check_actor:${uid}`).digest('hex').slice(0, 40)}`);
  async function summarize(label: string, user: Actor, results: Outcome[]) {
    const authoritative = await records(user.uid), candidate = await candidates(user.uid);
    const distribution: Record<string, number> = {};
    for (const result of results) distribution[String(result.status)] = (distribution[String(result.status)] ?? 0) + 1;
    const summary = { label, requests: results.length, distribution, server500: results.filter(r => r.status === 500).length,
      timeouts: results.filter(r => r.timeout).length, transportFailures: results.filter(r => r.status === null).length,
      authoritative: authoritative.size, canonical: candidate.size, candidateOnly: authoritative.empty && !candidate.empty,
      requestsTiming: results.map(r => ({ ordinal: r.ordinal, elapsedMs: r.elapsedMs, status: r.status, timeout: r.timeout, code: r.code })),
      authorityBeforeCandidate: candidate.empty || (!authoritative.empty && authoritative.docs[0].createTime.toMillis() <= candidate.docs[0].createTime.toMillis()),
      limiterDocumentExists: (await limiterRef(user.uid).get()).exists };
    evidence.push(summary);
    writeFileSync("C:\\Users\\강민균\\AppData\\Local\\Temp\\actorology-final-five-20261002\\soak-1790919604877\\checkpoint.json", JSON.stringify({records: evidence, process: {pid:process.pid,uptime:process.uptime(),memoryUsage:process.memoryUsage()}}, null, 2));
    if (/^(20-way-|100-way-)/.test(label)) {
      if (results.some(r => r.status !== 200 || r.timeout) || summary.authoritative !== 1 || summary.canonical !== 1 || summary.candidateOnly || !summary.authorityBeforeCandidate)
        throw Error('BOUNDED_RELIABILITY_STOP:' + label);
    } console.log('PILOT_LIMITER_EVIDENCE', JSON.stringify({ ...summary, requestsTiming: undefined }));
    return { authoritative, candidate, summary };
  }
  async function assertSuccess(label: string, user: Actor, results: Outcome[], productionId = A) {
    const state = await summarize(label, user, results);
    expect(results.some(r => r.status === 200)).toBe(true);
    expect(results.every(r => r.status === 200)).toBe(true);
    expect(state.authoritative.size).toBe(1); expect(state.candidate.size).toBe(1);
    expect(state.summary.authorityBeforeCandidate).toBe(true); expect(state.summary.candidateOnly).toBe(false);
    expect(state.summary.limiterDocumentExists).toBe(false);
    expect(state.authoritative.docs[0].data()).toMatchObject({ userId: user.uid, productionId, date: localDateStr(), answers });
    for (const result of results) expect(result.body).toMatchObject({ success: true, userId: user.uid, productionId, date: localDateStr(), metrics: { date: localDateStr() } });
    return state;
  }
  it('single Morning, exact retry immutable, and exhausted limiter sentinel is untouched', async () => {
    const user = await actor(); const sentinel = { count: 12, windowStart: Date.now(), lockedUntil: Date.now() + 60000 };
    await limiterRef(user.uid).set(sentinel);
    const first = await post(user); expect(first.status).toBe(200);
    const before = (await records(user.uid)).docs[0];
    const retry = await post(user); expect(retry.body).toMatchObject({ existing: true, success: true });
    const after = (await records(user.uid)).docs[0]; expect(after.data()).toEqual(before.data()); expect(after.updateTime).toEqual(before.updateTime);
    expect((await candidates(user.uid)).size).toBe(1); expect((await limiterRef(user.uid).get()).data()).toEqual(sentinel);
    const result = await summarize('single-reuse-sentinel', user, [first, retry]); expect(result.summary.authorityBeforeCandidate).toBe(true);
  });
  it.each(mode === 'SCOPED_DC2' ? Array.from({ length: 10 }, (_, i) => i + 1) : [1])('20 concurrent clean identity run %s', async run => {
    const user = await actor();
    const results = await Promise.all(Array.from({ length: 20 }, (_, ordinal) => post(user, A, {}, ordinal)));
    await assertSuccess(`20-way-${run}`, user, results);
  });
  it.each([1])('100-way diagnostic robustness, no data corruption run %s', async run => {
    const user = await actor(); const results = await Promise.all(Array.from({ length: 100 }, (_, ordinal) => post(user, A, {}, ordinal)));
    const result = await summarize(`100-way-${run}`, user, results);
    expect(result.authoritative.size).toBeLessThanOrEqual(1); expect(result.candidate.size).toBeLessThanOrEqual(1);
    expect(result.summary.candidateOnly).toBe(false);
    if (result.authoritative.size) expect(result.authoritative.docs[0].data()).toMatchObject({ userId: user.uid, productionId: A, answers });
  });
  it('20 different actors are isolated concurrently', async () => {
    const users = await Promise.all(Array.from({ length: 20 }, () => actor()));
    const results = await Promise.all(users.map((user, ordinal) => post(user, A, {}, ordinal)));
    for (let i = 0; i < users.length; i++) await assertSuccess(`different-actor-${i}`, users[i], [results[i]]);
  });
  it('different productions retain the frozen storage matrix without rewrite', async () => {
    const user = await actor(); const first = await post(user); expect(first.status).toBe(200);
    const before = (await records(user.uid)).docs[0]; const second = await post(user, B);
    if (mode === 'LEGACY_COMPAT') {
      expect(second.status).toBe(422); expect(second.code).toBe('DAILY_CHECK_LEGACY_IDENTITY_CONFLICT');
      expect((await records(user.uid)).size).toBe(1); expect((await candidates(user.uid)).size).toBe(1);
    } else {
      expect(second.status).toBe(200); expect(second.body).toMatchObject({ productionId: B });
      const stored = await records(user.uid); expect(stored.size).toBe(2);
      expect(stored.docs.map(d => d.data().productionId).sort()).toEqual([A, B].sort()); expect((await candidates(user.uid)).size).toBe(2);
    }
    expect((await before.ref.get()).data()).toEqual(before.data());
    await summarize('different-production', user, [first, second]);
  });
  it.each(['unauthenticated', 'unapproved', 'non-actor', 'membership', 'consent', 'malformed'])('security rejection %s writes nothing', async kind => {
    const user = await actor(kind === 'unapproved' ? { status: 'pending' } : kind === 'non-actor' ? { role: 'staff' } : kind === 'membership' ? { productionIds: [] } : {});
    if (kind === 'consent') await db.doc(`users/${user.uid}/consents/v1`).update({ revoked: true });
    const result = await post(kind === 'unauthenticated' ? { ...user, token: '' } : user, A,
      kind === 'malformed' ? { answers: { fatigue_current: { responseState: 'ANSWERED', value: 11 } } } : {});
    expect(result.status).toBe(kind === 'malformed' ? 422 : kind === 'unauthenticated' ? 401 : 403);
    const state = await summarize(`deny-${kind}`, user, [result]); expect(state.authoritative.size).toBe(0); expect(state.candidate.size).toBe(0);
  });
  it('client fake legacy/Pilot mode and storage hints cannot change server-owned modes', async () => {
    const user = await actor(); await assertSuccess('spoof-hints', user, [await post(user, A, {
      rateLimitMode: 'LEGACY_TRANSACTIONAL', ACTOROLOGY_DAILY_CHECK_RATE_LIMIT_MODE: 'LEGACY_TRANSACTIONAL',
      storageMode: mode === 'LEGACY_COMPAT' ? 'SCOPED_DC2' : 'LEGACY_COMPAT' })]);
    const stored = (await records(user.uid)).docs[0]; expect(stored.id).toBe(mode === 'LEGACY_COMPAT' ? `${user.uid}_${localDateStr()}` : dailyCheckId(user.uid, A, localDateStr()));
  });
  it('stale client keeps the exact existing allowed storage matrix', async () => {
    const user = await actor(); await post(user);
    const result = await post(user, A, { clientCapability: undefined });
    expect(result.status).toBe(mode === 'LEGACY_COMPAT' ? 200 : 503);
    if (mode !== 'LEGACY_COMPAT') expect(result.code).toBe('CLIENT_UPGRADE_REQUIRED');
    expect((await records(user.uid)).size).toBe(1); expect((await candidates(user.uid)).size).toBe(1);
    await summarize('stale-client', user, [result]);
  });
});
