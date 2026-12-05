import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useOfflineQueueStore } from '../stores/useOfflineQueueStore';
import { useAuthStore } from '../stores/useAuthStore';
import { submitDailyCheck } from '../services/checkinSubmission';
import { getMorningServerDate } from '../services/morningCheck';
import { verifyActorContext } from '../services/actorBootstrap';

beforeEach(async () => {
  vi.clearAllMocks(); sessionStorage.clear();
  Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
  useAuthStore.setState({ user: { uid: 'synthetic-date-transition' } as never,
    profile: { role: 'actor', status: 'approved', productionIds: ['synthetic-prod'] } as never, isLocked: false });
  await useOfflineQueueStore.getState().clearQueueForUser('synthetic-date-transition');
  vi.mocked(verifyActorContext).mockResolvedValue({ profile: { role: 'actor', status: 'approved', productionIds: ['synthetic-prod'] }, context: {} } as never);
  vi.mocked(getMorningServerDate).mockResolvedValue('2026-10-02');
  vi.mocked(submitDailyCheck).mockResolvedValue({ success: true, existing: false,
    userId: 'synthetic-date-transition', productionId: 'synthetic-prod', date: '2026-10-02',
    metrics: { date: '2026-10-02' } } as never);
});
afterEach(() => vi.restoreAllMocks());

it('acceptance negative: queued previous-day Morning answers require review, not automatic new-day submission', async () => {
  await useOfflineQueueStore.getState().enqueue({ userId: 'synthetic-date-transition', productionId: 'synthetic-prod',
    date: '2026-10-01', serverSubmissionDay: '2026-10-01', questionnaireVersion: 'ASDC_MORNING_V1', answers: {} });
  await useOfflineQueueStore.getState().flushQueue();
  expect(submitDailyCheck).not.toHaveBeenCalled();
  expect(useOfflineQueueStore.getState().pendingCount).toBe(1);
  expect(sessionStorage.length).toBe(0);
  expect(useOfflineQueueStore.getState().dateReviewScope).toBe(JSON.stringify(['synthetic-date-transition', 'synthetic-prod']));
  expect(await useOfflineQueueStore.getState().hasPendingMorningCheckin('synthetic-date-transition', 'synthetic-prod')).toBe(true);
});

it('unknown day is retained even when its device day happens to equal fresh server day', async () => {
  await useOfflineQueueStore.getState().enqueue({ userId: 'synthetic-date-transition', productionId: 'synthetic-prod',
    date: '2026-10-02', questionnaireVersion: 'ASDC_MORNING_V1', answers: {} });
  await useOfflineQueueStore.getState().flushQueue();
  expect(submitDailyCheck).not.toHaveBeenCalled();
  expect(useOfflineQueueStore.getState().pendingCount).toBe(1);
  expect(sessionStorage.length).toBe(0);
});

it('same known server day still syncs normally and verifies fresh submission identity', async () => {
  await useOfflineQueueStore.getState().enqueue({ userId: 'synthetic-date-transition', productionId: 'synthetic-prod',
    date: '2026-10-02', serverSubmissionDay: '2026-10-02', questionnaireVersion: 'ASDC_MORNING_V1', answers: {} });
  await useOfflineQueueStore.getState().flushQueue();
  expect(submitDailyCheck).toHaveBeenCalledTimes(1);
  expect(submitDailyCheck).toHaveBeenCalledWith(expect.objectContaining({ date: '2026-10-02' }), '2026-10-02');
  expect(useOfflineQueueStore.getState().pendingCount).toBe(0);
});

it('retains a queued check-in when the server day is unavailable', async () => {
  vi.mocked(getMorningServerDate).mockResolvedValueOnce(null);
  await useOfflineQueueStore.getState().enqueue({ userId: 'synthetic-date-transition', productionId: 'synthetic-prod',
    date: '2026-10-02', serverSubmissionDay: '2026-10-02', questionnaireVersion: 'ASDC_MORNING_V1', answers: {} });
  await useOfflineQueueStore.getState().flushQueue();
  expect(submitDailyCheck).not.toHaveBeenCalled();
  expect(useOfflineQueueStore.getState().pendingCount).toBe(1);
  expect(useOfflineQueueStore.getState().retryScope).toBe(JSON.stringify(['synthetic-date-transition', 'synthetic-prod']));
});

it('review acknowledgement never deletes a newer queued revision from the same draft instance', async () => {
  await useOfflineQueueStore.getState().enqueue({ userId: 'synthetic-date-transition', productionId: 'synthetic-prod',
    date: '2026-10-01', questionnaireVersion: 'ASDC_MORNING_V1', answers: {},
    partialDraftRevision: 'newer-revision', partialDraftInstanceId: 'same-instance' });
  await useOfflineQueueStore.getState().acknowledgeReviewedMorning('synthetic-date-transition', 'synthetic-prod', 'older-revision', 'same-instance');
  expect(useOfflineQueueStore.getState().pendingCount).toBe(1);
  // Actual encrypted deletion is covered by native IndexedDB browser evidence;
  // this JSDOM negative probe must not fabricate an IndexedDB success path.
});
