import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { localDateStr } from '../functions/src/helpers';
import { dailyCheckId } from '../functions/src/dailyCheckIdentity';
const projectId = 'demo-actorology-step2f';
const enabled = process.env.GCLOUD_PROJECT === projectId && process.env.FIRESTORE_EMULATOR_HOST === '127.0.0.1:18080' &&
  process.env.FIREBASE_AUTH_EMULATOR_HOST === '127.0.0.1:19099';
const productionId = 'synthetic_morning_integration';
const answers = { sleep_duration_min: { responseState: 'ANSWERED', value: 487 }, sleep_quality: { responseState: 'ANSWERED', value: 4 },
  support_request_status: { responseState: 'ANSWERED', value: 'YES' }, preferred_support_timing: { responseState: 'ANSWERED', value: 'DURING_BREAK' },
  support_request_note: { responseState: 'ANSWERED', value: 'SYNTHETIC_MORNING_NOTE' } };
describe.skipIf(!enabled)('REAL_EMULATOR Morning authoritative intake', () => {
  let app: ReturnType<typeof initializeApp>; let sequence = 0;
  beforeAll(() => { app = initializeApp({ projectId }, `morning-${Date.now()}`); });
  afterAll(async () => { if (app) await deleteApp(app); });
  async function actor() {
    const uid = `synthetic_morning_${Date.now()}_${sequence++}`;
    const email = `${uid}@actorology.invalid`, password = 'Synthetic-Morning-Only!';
    await getAuth(app).createUser({ uid, email, password });
    const db = getFirestore(app);
    await db.doc(`users/${uid}`).set({ role: 'actor', status: 'approved', productionIds: [productionId], activeProductionId: productionId });
    await db.doc(`users/${uid}/consents/v1`).set({ accepted: true, acceptedAt: new Date().toISOString(), consentType: 'daily_check_privacy', consentVersion: 'v1' });
    const response = await fetch('http://127.0.0.1:19099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=synthetic', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, returnSecureToken: true }) });
    const body = await response.json(); if (!response.ok || !body.idToken) throw new Error('SYNTHETIC_AUTH_FAILED');
    return { uid, token: body.idToken as string };
  }
  async function post(user: Awaited<ReturnType<typeof actor>>, extra = {}) {
    const response = await fetch(`http://127.0.0.1:15001/${projectId}/asia-northeast3/api/me/daily-check`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` },
      body: JSON.stringify({ productionId, date: '1999-01-01', questionnaireVersion: 'ASDC_MORNING_V1',
        clientCapability: 'daily_check_scoped_identity_v1', answers, ...extra }), signal: AbortSignal.timeout(55000) });
    return { status: response.status, body: await response.json() };
  }
  it('single-user real HTTP stores Morning values and verifies authoritative-before-candidate ordering', async () => {
    const user = await actor(), db = getFirestore(app);
    const canonicalSubmission = { kind: 'CLIENT_SUBMISSION', contractId: 'ACRDC-001', contractVersion: 'ACRDC-0.1-DRAFT', registryVersion: 'AMR-1.0-DRAFT',
      submissionId: `synthetic_submission_${sequence}`, requestedProjectId: productionId, productionDayKey: localDateStr(), questionnaireVersion: 'ASDC-Q-0.1',
      idempotencyKey: `synthetic-morning-key-${sequence}`, clientSubmittedAt: new Date().toISOString(),
      responses: [{ questionId: 'ASDC-SLP-01', fieldName: 'sleep_duration_min', responseState: 'ANSWERED', value: 487 }] };
    const result = await post(user, { canonicalSubmission });
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({ success: true, userId: user.uid, productionId, date: localDateStr(), questionnaireVersion: 'ASDC_MORNING_V1' });
    expect(Object.keys(result.body.metrics).sort()).toEqual(['date', 'questionnaireVersion']);
    const record = await db.doc(`checkins/${dailyCheckId(user.uid, productionId, localDateStr())}`).get();
    expect(record.data()).toMatchObject({ answers, userId: user.uid, productionId, date: localDateStr() });
    const candidates = await db.collection('__emulator_canonical_daily_checks').where('authenticatedActorId', '==', user.uid).get();
    expect(candidates.size).toBe(1);
    expect(record.createTime!.toMillis()).toBeLessThanOrEqual(candidates.docs[0].createTime.toMillis());
    expect((await post(user)).body.existing).toBe(true);
    expect((await db.collection('checkins').where('userId', '==', user.uid).get()).size).toBe(1);
  });
  it.each([{ fatigue_current: { responseState: 'ANSWERED', value: 11 } }, { body_region_events: { responseState: 'ANSWERED', value: ['HEAD'] } },
    { sleep_quality: { responseState: 'MISSING', missingCode: 'OT_OTHER' } }, { readiness: 99 }])('malformed canonical input produces 422 and zero downstream records', async invalid => {
    const user = await actor(), db = getFirestore(app);
    expect((await post(user, { answers: invalid })).status).toBe(422);
    expect((await db.collection('checkins').where('userId', '==', user.uid).get()).size).toBe(0);
    expect((await db.collection('__emulator_canonical_daily_checks').where('authenticatedActorId', '==', user.uid).get()).size).toBe(0);
  });
  it('keeps old six-answer submissions valid and excludes Morning envelopes from legacy baseline samples', async () => {
    const user = await actor(), db = getFirestore(app);
    const legacyAnswers = { perceivedRecovery: 3, fatigue: 3, mentalTension: 3, energyLevel: 3, focusArea: 'General', sceneDemand: 3 };
    for (let index = 1; index <= 13; index++) {
      const date = new Date(Date.now() - index * 86400000).toISOString().slice(0, 10);
      await db.doc(`checkins/synthetic-mixed-history-${user.uid}-${index}`).set({ userId: user.uid, productionId, date,
        answers: index <= 7 ? answers : legacyAnswers, metrics: { date },
        ...(index <= 7 ? { questionnaireVersion: 'ASDC_MORNING_V1' } : {}) });
    }
    const result = await post(user, { questionnaireVersion: undefined, answers: legacyAnswers });
    expect(result.status).toBe(200);
    expect(result.body.metrics.personalContext).toMatchObject({ sampleSize: 6, baselineApplied: false });
    expect(result.body.questionnaireVersion).toBeNull();
    expect(result.body.metrics.answers.perceivedRecovery).toBe(3);
  });
});
