import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
vi.unmock('../services/checkinSubmission');
import { submitDailyCheck, type DailyCheckSubmission } from '../services/checkinSubmission';
import { useAuthStore } from '../stores/useAuthStore';
import { useOfflineQueueStore } from '../stores/useOfflineQueueStore';
import { getTodayMetricsCache, saveTodayMetricsCache } from '../utils/storage';

const payload: DailyCheckSubmission = { userId: 'actor', productionId: 'B', date: '2026-09-19', answers: {
  perceivedRecovery: 3, fatigue: 3, mentalTension: 3, energyLevel: 3, sceneDemand: 3, focusArea: 'General',
} };
const good = () => ({ success: true, userId: 'actor', productionId: 'B', date: '2026-09-20', metrics: { date: '2026-09-20' } });
const respond = (body: unknown) => vi.mocked(fetch).mockResolvedValue({ ok: true, json: async () => body } as Response);
describe('Daily Check response identity at the shared submission boundary', () => {
  beforeEach(async () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-09-20T03:00:00Z'));
    sessionStorage.clear();
    useAuthStore.setState({ user: { uid: 'actor', getIdToken: async () => 'synthetic' } as never, isLocked: false, profile: { role: 'actor', status: 'approved' } as never });
    await useOfflineQueueStore.getState().clearQueueForUser('actor');
    vi.stubGlobal('fetch', vi.fn());
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
  it.each(['productionId', 'userId', 'date'])('E: online submission rejects wrong %s before cache continuation', async (field) => {
    respond({ ...good(), [field]: 'wrong' });
    const continuation = vi.fn((response) => saveTodayMetricsCache({ uid: 'actor', productionId: 'B', dateKey: response.date }, response.metrics));
    await expect(submitDailyCheck(payload).then(continuation)).rejects.toMatchObject({ code: 'DAILY_CHECK_RESPONSE_IDENTITY_MISMATCH', status: 422 });
    expect(continuation).not.toHaveBeenCalled();
    expect(sessionStorage.length).toBe(0);
  });
  it('F: queue flush retains a mismatched response draft and does not cache it', async () => {
    respond({ ...good(), productionId: 'A' });
    await useOfflineQueueStore.getState().enqueue({ ...payload });
    await useOfflineQueueStore.getState().flushQueue();
    expect(useOfflineQueueStore.getState().pendingCount).toBe(1);
    expect(sessionStorage.length).toBe(0);
  });
  it('caches delayed queue submissions under the authoritative server date', async () => {
    respond(good());
    await useOfflineQueueStore.getState().enqueue({ ...payload });
    await useOfflineQueueStore.getState().flushQueue();
    expect(useOfflineQueueStore.getState().pendingCount).toBe(0);
    expect(getTodayMetricsCache({ uid: 'actor', productionId: 'B', dateKey: '2026-09-19' })).toBeNull();
    expect(getTodayMetricsCache({ uid: 'actor', productionId: 'B', dateKey: '2026-09-20' })).toEqual(good().metrics);
  });
  it('keeps a queued draft on HTTP 429 without caching a completion', async () => {
    vi.mocked(fetch).mockResolvedValue({ ok: false, status: 429,
      json: async () => ({ error_code: 'TOO_MANY_REQUESTS', message: 'TOO_MANY_REQUESTS' }) } as Response);
    await useOfflineQueueStore.getState().enqueue({ ...payload });
    await useOfflineQueueStore.getState().flushQueue();
    expect(useOfflineQueueStore.getState().pendingCount).toBe(1);
    expect(sessionStorage.length).toBe(0);
  });
  it('accepts a request spanning KST midnight', async () => {
    vi.setSystemTime(new Date('2026-09-19T14:59:59Z'));
    vi.mocked(fetch).mockImplementation(async () => { vi.setSystemTime(new Date('2026-09-19T15:00:01Z')); return { ok: true, json: async () => good() } as Response; });
    await expect(submitDailyCheck(payload)).resolves.toEqual(good());
  });
  it('rejects metrics whose date disagrees with the response', async () => {
    respond({ ...good(), metrics: { date: '2026-09-19' } });
    await expect(submitDailyCheck(payload)).rejects.toThrow('DAILY_CHECK_RESPONSE_IDENTITY_MISMATCH');
  });
  it.each(['2026-09-19T03:00:00Z', '2026-09-21T03:00:00Z'])('accepts authoritative server date with device clock %s', async (time) => {
    vi.setSystemTime(new Date(time));
    respond(good());
    await expect(submitDailyCheck(payload)).resolves.toEqual(good());
  });
  it('rejects an invalid calendar date even when metrics agree', async () => {
    respond({ ...good(), date: '2026-02-30', metrics: { date: '2026-02-30' } });
    await expect(submitDailyCheck(payload)).rejects.toThrow('DAILY_CHECK_RESPONSE_IDENTITY_MISMATCH');
  });
  it('does not accept a delayed response after account switch', async () => {
    vi.mocked(fetch).mockImplementation(async () => {
      useAuthStore.setState({ user: { uid: 'other' } as never });
      return { ok: true, json: async () => good() } as Response;
    });
    await expect(submitDailyCheck(payload)).rejects.toThrow('DAILY_CHECK_RESPONSE_IDENTITY_MISMATCH');
  });
  it('fails closed against the old-server contract without userId', async () => {
    respond({ ...good(), userId: undefined });
    await expect(submitDailyCheck(payload)).rejects.toThrow('DAILY_CHECK_RESPONSE_IDENTITY_MISMATCH');
  });
  it.each([
    { ...payload, userId: 'demo-synthetic-actor' },
    { ...payload, productionId: 'DEMO_PROD' },
  ])('requires server acceptance even for demo-looking identifiers', async (input) => {
    useAuthStore.setState({ user: { uid: input.userId, getIdToken: async () => 'synthetic' } as never });
    vi.mocked(fetch).mockResolvedValue({ ok: false, status: 403,
      json: async () => ({ error_code: 'FORBIDDEN', message: 'FORBIDDEN' }) } as Response);

    await expect(submitDailyCheck(input)).rejects.toMatchObject({ status: 403 });
    expect(fetch).toHaveBeenCalledOnce();
  });
  it('reports a capability without allowing the client to select a server storage mode', async () => {
    respond(good());
    await submitDailyCheck(payload);
    const body = JSON.parse(String(vi.mocked(fetch).mock.calls[0][1]?.body));
    expect(body.clientCapability).toBe('daily_check_scoped_identity_v1');
    expect(body).not.toHaveProperty('storageMode');
  });
  it('retains an encrypted draft on upgrade-required without caching success', async () => {
    vi.mocked(fetch).mockResolvedValue({ ok: false, status: 503,
      json: async () => ({ error_code: 'CLIENT_UPGRADE_REQUIRED', message: 'CLIENT_UPGRADE_REQUIRED' }) } as Response);
    await useOfflineQueueStore.getState().enqueue({ ...payload });
    await useOfflineQueueStore.getState().flushQueue();
    expect(useOfflineQueueStore.getState().pendingCount).toBe(1);
    expect(sessionStorage.length).toBe(0);
  });
  it('retains a bridge draft during server-first legacy-mode production conflict', async () => {
    vi.mocked(fetch).mockResolvedValue({ ok: false, status: 422,
      json: async () => ({ error_code: 'DAILY_CHECK_LEGACY_IDENTITY_CONFLICT', message: 'DAILY_CHECK_LEGACY_IDENTITY_CONFLICT' }) } as Response);
    await useOfflineQueueStore.getState().enqueue({ ...payload });
    await useOfflineQueueStore.getState().flushQueue();
    expect(useOfflineQueueStore.getState().pendingCount).toBe(1);
    expect(sessionStorage.length).toBe(0);
  });
});
