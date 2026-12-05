import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { apiClient } from '../api/apiClient';
import { useAuthStore } from '../stores/useAuthStore';
import { useOfflineQueueStore } from '../stores/useOfflineQueueStore';
import { submitDailyCheck } from '../services/checkinSubmission';

// WebCrypto polyfill for vitest
// @ts-expect-error - intentional test mock
import { webcrypto } from 'node:crypto';
if (!globalThis.crypto) {
  // @ts-expect-error - intentional test mock
  globalThis.crypto = webcrypto as Crypto;
}

describe('Security Layer (SSOT P1 & P3)', () => {
  beforeEach(() => {
    useAuthStore.setState({
      isLocked: false,
      user: { uid: 'test-actor-id' } as unknown as import('firebase/auth').User,
      profile: { id: 'test-actor-id', role: 'actor', status: 'approved' },
    });
    useOfflineQueueStore.getState().clearQueue();
  });

  afterEach(() => {
    useAuthStore.getState()._unlock();
  });

  it('apiClient: throws NETWORK_SHUTDOWN_LOCKED immediately when isLocked is true', async () => {
    useAuthStore.getState().lock();
    await expect(apiClient('/api/test')).rejects.toThrow('NETWORK_SHUTDOWN_LOCKED');
  });

  it('Offline Queue: does not decrypt or flush when locked', async () => {
    useAuthStore.getState().lock();
    expect(useAuthStore.getState().isLocked).toBe(true);

    const submitDailyCheckMock = vi.mocked(submitDailyCheck);
    submitDailyCheckMock.mockClear();

    await useOfflineQueueStore.getState().flushQueue();
    expect(submitDailyCheckMock).not.toHaveBeenCalled();
  });

  it('Offline Queue: enqueues and flushes check-ins successfully when unlocked', async () => {
    const submitDailyCheckMock = vi.mocked(submitDailyCheck);
    submitDailyCheckMock.mockClear();
    submitDailyCheckMock.mockResolvedValue({ success: true, date: '2026-05-27', productionId: 'test-prod-id', metrics: {} as unknown });

    const payload = {
      userId: 'test-actor-id',
      date: '2026-05-27',
      answers: { sleepDuration: 5 } as unknown,
      metrics: { sleep: 100, load: 10, readiness: 95 } as unknown,
      productionId: 'test-prod-id',
    };

    await useOfflineQueueStore.getState().enqueue(payload);

    expect(useOfflineQueueStore.getState().pendingCount).toBe(1);
    expect(localStorage.getItem('offlineQueue')).toBeNull();

    // Ensure we are unlocked and run flushQueue
    useAuthStore.getState()._unlock();
    await useOfflineQueueStore.getState().flushQueue();

    expect(submitDailyCheckMock).toHaveBeenCalledWith(payload);

    expect(useOfflineQueueStore.getState().pendingCount).toBe(0);
  });

  it('Offline Queue: retains items in queue if flush fails', async () => {
    const submitDailyCheckMock = vi.mocked(submitDailyCheck);
    submitDailyCheckMock.mockClear();
    submitDailyCheckMock.mockRejectedValue(new Error('Server write failure'));

    const payload = {
      userId: 'test-actor-id',
      date: '2026-05-27',
      answers: { sleepDuration: 5 } as unknown,
      metrics: { sleep: 100, load: 10, readiness: 95 } as unknown,
      productionId: 'test-prod-id',
    };

    await useOfflineQueueStore.getState().enqueue(payload);

    useAuthStore.getState()._unlock();
    await useOfflineQueueStore.getState().flushQueue();

    expect(useOfflineQueueStore.getState().pendingCount).toBe(1);
  });
});

describe('Backend abuse protection guardrails', () => {
  const functionsSource = readFileSync(resolve(process.cwd(), 'functions/src/index.ts'), 'utf8');
  const firebaseServiceSource = readFileSync(resolve(process.cwd(), 'src/services/firebaseService.ts'), 'utf8');
  const firebaseConfigSource = readFileSync(resolve(process.cwd(), 'src/firebase/config.ts'), 'utf8');
  const authStoreSource = readFileSync(resolve(process.cwd(), 'src/stores/useAuthStore.ts'), 'utf8');
  const apiClientSource = readFileSync(resolve(process.cwd(), 'src/api/apiClient.ts'), 'utf8');
  const firestoreRulesSource = readFileSync(resolve(process.cwd(), 'firestore.rules'), 'utf8');

  it('protects check-email with both IP and account keyed rate limits', () => {
    expect(functionsSource).toContain('CHECK_EMAIL_IP_RATE_LIMIT');
    expect(functionsSource).toContain('CHECK_EMAIL_ACCOUNT_RATE_LIMIT');
    expect(functionsSource).toContain("assertRateLimit('check_email_ip'");
    expect(functionsSource).toContain("assertRateLimit('check_email_account'");
  });

  it('protects daily-check submissions with actor keyed rate limiting and sterile 429 errors', () => {
    expect(functionsSource).toContain('DAILY_CHECK_RATE_LIMIT');
    expect(functionsSource).toContain("assertRateLimit('daily_check_actor'");
    expect(functionsSource).toContain("err.message === 'TOO_MANY_REQUESTS'");
    expect(functionsSource).toContain("errorCode = '429'");
  });

  it('makes the server own the date and create each daily check only once', () => {
    expect(functionsSource).toContain('const date = localDateStr();');
    expect(functionsSource).toContain('DAILY_CHECK_ALREADY_EXISTS');
    expect(functionsSource).toContain('tx.create(checkinRef');
    expect(functionsSource).not.toContain("checkinRef.set({");
  });

  it('does not ship the retired PIN or anonymous invitation flow', () => {
    expect(functionsSource).not.toContain('/auth/redeem-invitation');
    expect(functionsSource).not.toContain('/staff/invitations');
    expect(functionsSource).not.toContain('generateInvitationCode');
    expect(firebaseServiceSource).not.toContain('/staff/invitations');
    expect(authStoreSource).not.toContain('signInAnonymously');
    expect(authStoreSource).not.toContain('signInWithPin');
  });

  it('initializes Firebase App Check when a site key is configured', () => {
    expect(firebaseConfigSource).toContain('initializeAppCheck');
    expect(firebaseConfigSource).toContain('ReCaptchaV3Provider');
    expect(firebaseConfigSource).toContain('VITE_FIREBASE_APP_CHECK_SITE_KEY');
    expect(firebaseConfigSource).toContain('isTokenAutoRefreshEnabled: true');
  });

  it('sends App Check tokens on custom API requests and verifies them server-side when required', () => {
    expect(apiClientSource).toContain('getAppCheckToken');
    expect(apiClientSource).toContain('X-Firebase-AppCheck');
    expect(functionsSource).toContain('verifyToken(appCheckToken)');
    expect(functionsSource).toContain('REQUIRE_APP_CHECK');
  });

  it('routes administrator writes through an audited server boundary', () => {
    expect(functionsSource).toContain("app.get('/admin/control-center'");
    expect(functionsSource).toContain("app.post('/staff/users/:uid/status'");
    expect(functionsSource).toContain("app.post('/admin/users/:uid/production'");
    expect(functionsSource).toContain("app.post('/admin/productions'");
    expect(functionsSource).toContain("db.collection('admin_audit_logs').doc()");
    expect(functionsSource).toContain("next(apiError('REAUTH_REQUIRED', 401))");
    expect(firebaseServiceSource).toContain("apiClient('/admin/control-center')");
    expect(firestoreRulesSource).toContain('match /admin_audit_logs/{logId}');
    expect(firestoreRulesSource).toContain('allow read, write: if false;');
    expect(firestoreRulesSource).toContain('// Membership, status, role, and deletion are server-governed operations.');
  });

  it('keeps non-admin production switching assigned while allowing audited admin movement', () => {
    expect(functionsSource).toContain("app.post('/me/active-production'");
    expect(functionsSource).toContain("const hasProductionAccess = requesterProfile.role === 'admin'");
    expect(functionsSource).toContain("action: 'production.switch'");
    expect(functionsSource).toContain("db.collection('operational_access_logs').doc()");
    expect(functionsSource).toContain('activeProductionId: productionId');
    expect(functionsSource).toContain('productionIds: Array.from(new Set([...adminProfile.productionIds, productionId]))');
    expect(firebaseServiceSource).toContain("apiClient('/me/active-production'");
    expect(firebaseServiceSource).not.toContain('updateDoc(userRef, { activeProductionId');
    expect(firestoreRulesSource).toContain('match /operational_access_logs/{logId}');
  });

});
