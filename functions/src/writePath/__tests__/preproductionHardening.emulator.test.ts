// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- Vitest supplies test globals; Functions compiles but never executes this synthetic fixture.
// @ts-nocheck
import { applicationDefault, deleteApp, getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { buildPrivacySafeWriteAuditEvent } from '../auditEvent';
import { getCanonicalWriteFeatureGates } from '../featureGates';
import {
  evaluatePreproductionHardeningGate,
  resolveRuntimeEnvironment,
} from '../preproductionHardeningGate';

const { verifyTokenMock } = vi.hoisted(() => ({ verifyTokenMock: vi.fn() }));
vi.mock('firebase-admin/app-check', () => ({
  getAppCheck: () => ({ verifyToken: verifyTokenMock }),
}));

import { setupAppCheckMiddleware } from '../../middleware';

const projectId = 'demo-actorology-step2f';
const emulatorActive = Boolean(
  process.env.FIRESTORE_EMULATOR_HOST &&
  process.env.FIREBASE_AUTH_EMULATOR_HOST,
);
const apiUrl = `http://127.0.0.1:5001/${projectId}/asia-northeast3/api/me/daily-check`;
const managedEnvKeys = [
  'REQUIRE_APP_CHECK',
  'FUNCTIONS_REQUIRE_APP_CHECK',
  'ACTOROLOGY_APP_CHECK_EMULATOR_BYPASS',
  'ACTOROLOGY_PREPRODUCTION_TEST_MODE',
  'ACTOROLOGY_CANONICAL_WRITE_ENABLED',
  'ACTOROLOGY_RUNTIME_ENVIRONMENT',
  'FIRESTORE_EMULATOR_HOST',
  'FUNCTIONS_EMULATOR',
  'FIREBASE_EMULATOR_HUB',
  'GCLOUD_PROJECT',
  'GOOGLE_CLOUD_PROJECT',
  'FIREBASE_CONFIG',
] as const;
const originalEnv = Object.fromEntries(managedEnvKeys.map((key) => [key, process.env[key]]));

function replaceManagedEnv(env: Record<string, string | undefined>) {
  for (const key of managedEnvKeys) delete process.env[key];
  for (const [key, value] of Object.entries(env)) {
    if (value !== undefined) process.env[key] = value;
  }
}

function safeEmulatorEnv(overrides: Record<string, string | undefined> = {}) {
  return {
    ACTOROLOGY_CANONICAL_WRITE_ENABLED: 'true',
    ACTOROLOGY_APP_CHECK_EMULATOR_BYPASS: 'true',
    ACTOROLOGY_PREPRODUCTION_TEST_MODE: 'true',
    FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080',
    FUNCTIONS_EMULATOR: 'true',
    GCLOUD_PROJECT: projectId,
    ...overrides,
  };
}

async function invokeAppCheckMiddleware(input: {
  env: Record<string, string | undefined>;
  token?: string;
  verifyError?: unknown;
}) {
  replaceManagedEnv(input.env);
  verifyTokenMock.mockReset();
  if (input.verifyError) verifyTokenMock.mockRejectedValueOnce(input.verifyError);
  else verifyTokenMock.mockResolvedValueOnce({ appId: 'synthetic-app' });
  const handlers: Array<(req: unknown, res: unknown, next: (error?: Error) => void) => Promise<void>> = [];
  setupAppCheckMiddleware({ use: (handler: typeof handlers[number]) => handlers.push(handler) } as never);
  const res = { locals: {} as Record<string, unknown> };
  const errors: Error[] = [];
  await handlers[0]({ method: 'POST', get: () => input.token } as never, res as never, (error?: Error) => {
    if (error) errors.push(error);
  });
  return { outcome: res.locals.appCheckOutcome, error: errors[0] };
}

describe('Step 2I Functions hardening scenarios', () => {
  afterEach(() => replaceManagedEnv(originalEnv));

  it('FT-01 permits only the explicit local App Check bypass envelope', async () => {
    const accepted = await invokeAppCheckMiddleware({ env: safeEmulatorEnv() });
    expect(accepted).toEqual({ outcome: 'EMULATOR_BYPASS', error: undefined });
    const missingExplicitFlag = await invokeAppCheckMiddleware({
      env: safeEmulatorEnv({ ACTOROLOGY_APP_CHECK_EMULATOR_BYPASS: undefined }),
    });
    expect(missingExplicitFlag.outcome).toBe('CONFIG_MISSING');
  });

  it('FT-02 rejects a production-candidate request with a missing App Check token', async () => {
    const result = await invokeAppCheckMiddleware({
      env: { REQUIRE_APP_CHECK: 'true', ACTOROLOGY_RUNTIME_ENVIRONMENT: 'preproduction' },
    });
    expect(result.outcome).toBe('TOKEN_MISSING');
    expect(result.error?.message).toBe('UNAUTHORIZED');
  });

  it('FT-03 rejects an invalid App Check token', async () => {
    const result = await invokeAppCheckMiddleware({
      env: { REQUIRE_APP_CHECK: 'true', ACTOROLOGY_RUNTIME_ENVIRONMENT: 'preproduction' },
      token: 'synthetic-invalid-token',
      verifyError: { code: 'app-check/invalid-token' },
    });
    expect(result.outcome).toBe('TOKEN_INVALID');
    expect(result.error?.message).toBe('UNAUTHORIZED');
  });

  it('FT-04 fails closed when App Check enforcement config is missing', () => {
    const decision = evaluatePreproductionHardeningGate({
      env: { ACTOROLOGY_CANONICAL_WRITE_ENABLED: 'true' },
      appCheckOutcome: 'CONFIG_MISSING',
      authorityVerified: true,
      versionMatches: true,
    });
    expect(decision).toMatchObject({ canonicalCandidateEligible: false, failureCode: 'APP_CHECK_CONFIG_MISSING' });
  });

  it('FT-05 fails closed when App Check enforcement config is malformed', async () => {
    const middleware = await invokeAppCheckMiddleware({ env: { REQUIRE_APP_CHECK: 'TRUE' } });
    expect(middleware.outcome).toBe('CONFIG_MALFORMED');
    expect(middleware.error?.message).toBe('UNAUTHORIZED');
    expect(evaluatePreproductionHardeningGate({
      env: { ACTOROLOGY_CANONICAL_WRITE_ENABLED: 'true' },
      appCheckOutcome: 'CONFIG_MALFORMED', authorityVerified: true, versionMatches: true,
    }).canonicalCandidateEligible).toBe(false);
  });

  it('FT-06 fails closed for an unknown runtime environment', () => {
    const env = { ACTOROLOGY_CANONICAL_WRITE_ENABLED: 'true', ACTOROLOGY_RUNTIME_ENVIRONMENT: 'unexpected' };
    expect(resolveRuntimeEnvironment(env)).toBe('UNKNOWN');
    expect(evaluatePreproductionHardeningGate({
      env, appCheckOutcome: 'VERIFIED', authorityVerified: true, versionMatches: true,
    })).toMatchObject({ canonicalCandidateEligible: false, failureCode: 'UNKNOWN_ENVIRONMENT' });
  });

  it('FT-07 fails closed for an emulator project mismatch', () => {
    const decision = evaluatePreproductionHardeningGate({
      env: safeEmulatorEnv({ GCLOUD_PROJECT: 'not-approved-project' }),
      appCheckOutcome: 'EMULATOR_BYPASS', authorityVerified: true, versionMatches: true,
    });
    expect(decision).toMatchObject({ canonicalCandidateEligible: false, failureCode: 'PROJECT_ID_MISMATCH' });
  });

  it('FT-08 ignores body and query feature-gate spoof names', () => {
    const env = {
      BODY_CANONICAL_WRITE_ENABLED: 'true',
      QUERY_CANONICAL_WRITE_ENABLED: 'true',
    };
    expect(getCanonicalWriteFeatureGates(env).canonicalWriteEnabled).toBe(false);
    expect(evaluatePreproductionHardeningGate({
      env, appCheckOutcome: 'VERIFIED', authorityVerified: true, versionMatches: true,
    }).failureCode).toBe('FEATURE_DISABLED');
  });

  it('FT-09 ignores header and cookie feature-gate spoof names', () => {
    const env = {
      HEADER_CANONICAL_WRITE_ENABLED: 'true',
      COOKIE_CANONICAL_WRITE_ENABLED: 'true',
    };
    expect(getCanonicalWriteFeatureGates(env).canonicalWriteEnabled).toBe(false);
  });

  it('FT-10 preserves Legacy authority by blocking a denied sidecar without store access', () => {
    let canonicalStoreTouched = false;
    const decision = evaluatePreproductionHardeningGate({
      env: { ACTOROLOGY_CANONICAL_WRITE_ENABLED: 'true' },
      appCheckOutcome: 'CONFIG_MISSING', authorityVerified: true, versionMatches: true,
    });
    if (decision.canonicalCandidateEligible) canonicalStoreTouched = true;
    expect(canonicalStoreTouched).toBe(false);
    expect(decision.productionCanonicalWriteEligible).toBe(false);
  });

  it('FT-11 keeps every Canonical feature default OFF', () => {
    expect(getCanonicalWriteFeatureGates({})).toEqual({
      canonicalWriteEnabled: false,
      dualWriteEnabled: false,
      canonicalReadEnabled: false,
      productionCanonicalWriteEnabled: false,
    });
  });

  it('FT-12 makes Production canonical write impossible while project identity is unresolved', () => {
    const decision = evaluatePreproductionHardeningGate({
      env: {
        ACTOROLOGY_CANONICAL_WRITE_ENABLED: 'true',
        ACTOROLOGY_RUNTIME_ENVIRONMENT: 'production',
        GCLOUD_PROJECT: 'client-guessed-production-project',
      },
      appCheckOutcome: 'VERIFIED', authorityVerified: true, versionMatches: true,
    });
    expect(decision).toMatchObject({
      canonicalCandidateEligible: false,
      productionProjectConfigured: false,
      productionPilotEligible: false,
      productionCanonicalWriteEligible: false,
      failureCode: 'PRODUCTION_PROJECT_UNRESOLVED',
    });
  });

  it('emits only closed hardening metadata without identity, token, or payload fields', () => {
    const event = buildPrivacySafeWriteAuditEvent({
      resultCode: 'HARDENING_GATE_BLOCKED',
      failureCode: 'UNKNOWN_ENVIRONMENT',
      appCheckOutcome: 'VERIFIED',
      environmentGuardOutcome: 'UNKNOWN_ENVIRONMENT_BLOCKED',
      projectGuardOutcome: 'PROJECT_MISMATCH_BLOCKED',
      featureGateOutcome: 'HARDENING_BLOCKED',
    });
    expect(event).toMatchObject({ appCheckOutcome: 'VERIFIED', featureGateOutcome: 'HARDENING_BLOCKED' });
    expect(JSON.stringify(event)).not.toMatch(/uid|email|phone|token|responses|answers|bodyRegion/i);
  });
});

describe.skipIf(!emulatorActive)('Step 2I real Auth + Functions + Firestore Emulator boundary', () => {
  const runId = Date.now().toString();
  const uid = `synthetic_step2i_${runId}`;
  const email = `${uid}@actorology.invalid`;
  const password = 'Synthetic-Step2I-Only!';

  beforeAll(async () => {
    if (!getApps().length) initializeApp({ credential: applicationDefault(), projectId });
    await getAuth(getApp()).createUser({ uid, email, password });
    await getFirestore().doc(`users/${uid}`).set({ role: 'actor', status: 'approved', productionIds: ['demo_project_alpha'] });
    await getFirestore().doc(`users/${uid}/consents/v1`).set({
      accepted: true,
      acceptedAt: '2026-08-19T00:00:00.000Z',
      consentType: 'daily_check_privacy',
      consentVersion: 'v1',
    });
  });

  afterAll(async () => {
    const legacy = await getFirestore().collection('checkins').where('userId', '==', uid).get();
    const canonical = await getFirestore().collection('__emulator_canonical_daily_checks').where('authenticatedActorId', '==', uid).get();
    const batch = getFirestore().batch();
    for (const doc of [...legacy.docs, ...canonical.docs]) batch.delete(doc.ref);
    batch.delete(getFirestore().doc(`users/${uid}/consents/v1`));
    batch.delete(getFirestore().doc(`users/${uid}`));
    await batch.commit();
    await getAuth(getApp()).deleteUser(uid);
    if (getApps().length) await deleteApp(getApp());
  });

  it('FT-01/FT-10 accepts explicit Emulator bypass only after Legacy commit', async () => {
    const tokenResponse = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=synthetic', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    });
    const token = await tokenResponse.json() as { idToken?: string };
    expect(token.idToken).toBeTruthy();
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token.idToken}` },
      body: JSON.stringify({
        productionId: 'demo_project_alpha',
        answers: { perceivedRecovery: 4, fatigue: 2, mentalTension: 2, energyLevel: 4, focusArea: 'none', sceneDemand: 2 },
        canonicalSubmission: {
          kind: 'CLIENT_SUBMISSION', contractId: 'ACRDC-001', contractVersion: 'ACRDC-0.1-DRAFT',
          registryVersion: 'AMR-1.0-DRAFT', submissionId: `synthetic_step2i_${runId}`,
          requestedProjectId: 'demo_project_alpha', productionDayKey: '2026-08-19',
          questionnaireVersion: 'ASDC-Q-0.1', idempotencyKey: `synthetic-step2i-${runId}`,
          clientSubmittedAt: '2026-08-19T00:00:00.000Z',
          responses: [{ questionId: 'ASDC-SLP-01', fieldName: 'sleep_duration_min', responseState: 'ANSWERED', value: 480 }],
        },
      }),
    });
    expect(response.status).toBe(200);
    expect((await getFirestore().collection('checkins').where('userId', '==', uid).get()).size).toBe(1);
    expect((await getFirestore().collection('__emulator_canonical_daily_checks').where('authenticatedActorId', '==', uid).get()).size).toBe(1);
  }, 15_000);
});
