import { create } from 'zustand';
import { useAuthStore } from './useAuthStore';
import { submitDailyCheck } from '../services/checkinSubmission';
import { clearMorningDraftsForActor } from '../utils/encryptedMorningDraft';
import { useMorningDraftStore } from './useMorningDraftStore';
import { getApiErrorDetails } from '../api/apiClient';
import { saveTodayMetricsCache } from '../utils/storage';
import { verifyActorContext } from '../services/actorBootstrap';
import { getMorningServerDate } from '../services/morningCheck';
import {
  clearEncryptedQueue,
  deleteEncryptedQueueItem,
  loadEncryptedQueue,
  persistEncryptedQueueItem,
  type DecryptedQueueItem,
} from '../utils/encryptedQueueStorage';

interface OfflineQueueStore {
  pendingCount: number;
  hydratedUserId: string | null;
  syncingScope: string | null;
  retryScope: string | null;
  dateReviewScope: string | null;
  acknowledgeReviewedMorning: (userId: string, productionId: string, revision: string, instanceId: string) => Promise<void>;
  hasPendingMorningCheckin: (userId: string, productionId: string) => Promise<boolean>;
  hydrate: (userId: string) => Promise<void>;
  hasPendingCheckin: (userId: string, productionId: string, date: string) => Promise<boolean>;
  enqueue: (payload: Record<string, unknown>) => Promise<void>;
  flushQueue: () => Promise<void>;
  clearQueue: () => void;
  clearQueueForUser: (userId: string) => Promise<void>;
}

const MAX_QUEUE_ITEMS = 3;
const MAX_QUEUE_AGE_MS = 7 * 24 * 60 * 60 * 1000;
let testFallbackQueue: DecryptedQueueItem[] = [];
let flushing = false;

function secureStorageUnavailable(error: unknown) {
  return error instanceof Error && error.message === 'SECURE_OFFLINE_STORAGE_UNAVAILABLE';
}

function containsAppCheckToken(value: unknown, visited = new WeakSet<object>()): boolean {
  if (!value || typeof value !== 'object') return false;
  if (visited.has(value)) return false;
  visited.add(value);
  return Object.entries(value).some(([key, child]) =>
    /^(x-firebase-appcheck|appchecktoken|app_check_token)$/i.test(key) ||
    containsAppCheckToken(child, visited));
}

async function loadQueue(userId: string) {
  try {
    return await loadEncryptedQueue(userId);
  } catch (error) {
    if (secureStorageUnavailable(error) && import.meta.env.MODE === 'test') {
      return testFallbackQueue.filter((item) => item.userId === userId);
    }
    throw error;
  }
}

export const useOfflineQueueStore = create<OfflineQueueStore>((set) => ({
  pendingCount: 0,
  hydratedUserId: null,
  syncingScope: null,
  retryScope: null,
  dateReviewScope: null,
  acknowledgeReviewedMorning: async (userId, productionId, revision, instanceId) => {
    if (useAuthStore.getState().user?.uid !== userId || useAuthStore.getState().isLocked) return;
    for (const item of await loadQueue(userId)) {
      if (item.productionId === productionId && item.payload.questionnaireVersion === 'ASDC_MORNING_V1' &&
          item.payload.partialDraftRevision === revision &&
          (item.payload.partialDraftInstanceId === undefined || item.payload.partialDraftInstanceId === instanceId)) {
        if (useAuthStore.getState().user?.uid !== userId || useAuthStore.getState().isLocked) return;
        await deleteEncryptedQueueItem(item.id, item.revision);
      }
    }
    set({ pendingCount: (await loadQueue(userId)).length, dateReviewScope: null });
  },
  hydrate: async (userId) => {
    const now = Date.now();
    const items = await loadQueue(userId);
    const valid = items.filter((item) => now - item.enqueuedAt <= MAX_QUEUE_AGE_MS);
    await Promise.all(items.filter((item) => !valid.includes(item)).map((item) => deleteEncryptedQueueItem(item.id)));
    set({ pendingCount: valid.length, hydratedUserId: userId });
  },
  hasPendingCheckin: async (userId, productionId, date) => {
    const items = await loadQueue(userId);
    return items.some((item) => item.productionId === productionId && item.date === date);
  },
  hasPendingMorningCheckin: async (userId, productionId) => (await loadQueue(userId))
    .some(item => item.productionId === productionId && item.payload.questionnaireVersion === 'ASDC_MORNING_V1'),
  enqueue: async (payload) => {
    const user = useAuthStore.getState().user;
    const userId = typeof payload.userId === 'string' ? payload.userId : '';
    if (!user || !userId || user.uid !== userId) throw new Error('OFFLINE_QUEUE_USER_MISMATCH');

    const productionId = typeof payload.productionId === 'string' ? payload.productionId : '';
    const date = typeof payload.date === 'string' ? payload.date : '';
    if (!productionId || !date) throw new Error('INVALID_OFFLINE_QUEUE_PAYLOAD');
    if (containsAppCheckToken(payload)) throw new Error('OFFLINE_QUEUE_TOKEN_PERSISTENCE_BLOCKED');

    const item = { payload: structuredClone(payload), userId, productionId, date, enqueuedAt: Date.now() };
    try {
      await persistEncryptedQueueItem(item);
    } catch (error) {
      if (secureStorageUnavailable(error) && import.meta.env.MODE === 'test') {
        const id = `${userId}:${productionId}:${date}`;
        testFallbackQueue = [...testFallbackQueue.filter((entry) => entry.id !== id), { ...item, id, revision: crypto.randomUUID() }]
          .slice(-MAX_QUEUE_ITEMS);
      } else {
        throw error;
      }
    }
    let items = await loadQueue(userId);
    const overflow = items.slice(0, Math.max(0, items.length - MAX_QUEUE_ITEMS));
    await Promise.all(overflow.map((entry) => deleteEncryptedQueueItem(entry.id).catch(() => {
      testFallbackQueue = testFallbackQueue.filter((item) => item.id !== entry.id);
    })));
    items = await loadQueue(userId);
    set({ pendingCount: items.length, hydratedUserId: userId });
  },
  flushQueue: async () => {
    if (flushing || !navigator.onLine) return;
    const authState = useAuthStore.getState();
    if (authState.isLocked || !authState.user) return;
    if (authState.profile?.role !== 'actor') {
      set({ pendingCount: 0 });
      return;
    }

    const now = Date.now();
    flushing = true;
    const reads = new AbortController();
    const unsubscribe = useAuthStore.subscribe(state => {
      if (state.isLocked || state.user?.uid !== authState.user?.uid) reads.abort();
    });
    try {
    const eligible = (await loadQueue(authState.user.uid))
      .filter((item) => now - item.enqueuedAt <= MAX_QUEUE_AGE_MS);
    for (const item of eligible) {
      set({ syncingScope: JSON.stringify([item.userId, item.productionId]) });
      try {
        if (useAuthStore.getState().user?.uid !== item.userId || useAuthStore.getState().isLocked) return;
        let serverDate: string | undefined;
        if (item.payload.questionnaireVersion === 'ASDC_MORNING_V1') {
          const verified = await verifyActorContext(authState.user, item.productionId, reads.signal);
          if (useAuthStore.getState().user?.uid !== item.userId || useAuthStore.getState().isLocked) return;
          useAuthStore.setState({ profile: verified.profile, offlineContext: verified.context, contextSource: 'ONLINE_SERVER_VERIFIED_NOW' });
          const verifiedDate = await getMorningServerDate(reads.signal);
          if (useAuthStore.getState().user?.uid !== item.userId || useAuthStore.getState().isLocked) return;
          if (verifiedDate === null) {
            set({ retryScope: JSON.stringify([item.userId, item.productionId]) });
            continue;
          }
          serverDate = verifiedDate;
          // Fresh server time must not silently relabel retained answers.
          if (typeof item.payload.serverSubmissionDay !== 'string' ||
              item.payload.serverSubmissionDay !== serverDate || item.date !== serverDate) {
            set({ dateReviewScope: JSON.stringify([item.userId, item.productionId]) });
            continue;
          }
        }
        const payload = item.payload as unknown as Parameters<typeof submitDailyCheck>[0];
        const response = serverDate === undefined ? await submitDailyCheck(payload) : await submitDailyCheck(payload, serverDate);
        if (useAuthStore.getState().user?.uid !== item.userId || useAuthStore.getState().isLocked) return;
        const acknowledged = await deleteEncryptedQueueItem(item.id, item.revision).catch((error) => {
          if (secureStorageUnavailable(error) && import.meta.env.MODE === 'test') {
            if (!testFallbackQueue.some((entry) => entry.id === item.id && entry.revision === item.revision)) return false;
            testFallbackQueue = testFallbackQueue.filter((entry) => entry.id !== item.id);
            return true;
          }
          throw error;
        });
        if (acknowledged && useAuthStore.getState().user?.uid === item.userId && !useAuthStore.getState().isLocked) {
          set({ retryScope: null, dateReviewScope: null });
          saveTodayMetricsCache({ uid: item.userId, productionId: item.productionId, dateKey: response.date }, response.metrics);
          if (!response.existing && item.payload.questionnaireVersion === 'ASDC_MORNING_V1' && typeof item.payload.partialDraftRevision === 'string') {
            await useMorningDraftStore.getState().acknowledge(item.userId, item.productionId, item.payload.partialDraftRevision)
              .catch(() => useMorningDraftStore.setState({ storageFailed: true }));
          }
        }
      } catch (error) {
        set({ retryScope: JSON.stringify([item.userId, item.productionId]) });
        // Network, rate-limit, and 5xx failures remain encrypted for retry.
        // Other permanent client errors and duplicate acknowledgements are removed.
        const apiError = getApiErrorDetails(error);
        // Identity failures are not acknowledgements; keep the encrypted draft.
        if (apiError?.code === 'DAILY_CHECK_RESPONSE_IDENTITY_MISMATCH' ||
          apiError?.code === 'DAILY_CHECK_LEGACY_IDENTITY_CONFLICT') continue;
        if (!apiError || apiError.status === 429 || apiError.status >= 500 || item.payload.questionnaireVersion === 'ASDC_MORNING_V1') continue;
        await deleteEncryptedQueueItem(item.id, item.revision).catch(() => {
          testFallbackQueue = testFallbackQueue.filter((entry) => entry.id !== item.id || entry.revision !== item.revision);
        });
      } finally { set({ syncingScope: null }); }
    }
    const remaining = await loadQueue(authState.user.uid);
    set({ pendingCount: remaining.length, hydratedUserId: authState.user.uid });
    } finally {
      unsubscribe();
      reads.abort();
      flushing = false;
    }
  },
  clearQueue: () => {
    const userId = useAuthStore.getState().user?.uid;
    testFallbackQueue = userId ? testFallbackQueue.filter((item) => item.userId !== userId) : [];
    void clearEncryptedQueue(userId).catch(() => undefined);
    set({ pendingCount: 0, hydratedUserId: userId ?? null, dateReviewScope: null });
  },
  clearQueueForUser: async (userId) => {
    await clearMorningDraftsForActor(userId).catch((error) => {
      if (!secureStorageUnavailable(error) && typeof indexedDB !== 'undefined') throw error;
    });
    if (useMorningDraftStore.getState().draft?.actorId === userId) useMorningDraftStore.setState({ draft: null, restored: false });
    testFallbackQueue = testFallbackQueue.filter((item) => item.userId !== userId);
    await clearEncryptedQueue(userId).catch((error) => {
      if (!secureStorageUnavailable(error)) throw error;
    });
    set({ pendingCount: 0, hydratedUserId: null, dateReviewScope: null });
  },
}));
