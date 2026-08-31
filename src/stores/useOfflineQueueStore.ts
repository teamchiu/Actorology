import { create } from 'zustand';
import { useAuthStore } from './useAuthStore';
import { submitDailyCheck } from '../services/checkinSubmission';
import { getApiErrorDetails } from '../api/apiClient';
import { saveTodayMetricsCache } from '../utils/storage';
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
        testFallbackQueue = [...testFallbackQueue.filter((entry) => entry.id !== id), { ...item, id }]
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
    const authState = useAuthStore.getState();
    if (authState.isLocked || !authState.user) return;
    if (authState.profile?.role !== 'actor') {
      set({ pendingCount: 0 });
      return;
    }

    const now = Date.now();
    const eligible = (await loadQueue(authState.user.uid))
      .filter((item) => now - item.enqueuedAt <= MAX_QUEUE_AGE_MS);
    for (const item of eligible) {
      try {
        const response = await submitDailyCheck(item.payload as unknown as Parameters<typeof submitDailyCheck>[0]);
        saveTodayMetricsCache({ uid: item.userId, productionId: item.productionId, dateKey: item.date }, response.metrics);
        await deleteEncryptedQueueItem(item.id).catch((error) => {
          if (secureStorageUnavailable(error) && import.meta.env.MODE === 'test') {
            testFallbackQueue = testFallbackQueue.filter((entry) => entry.id !== item.id);
            return;
          }
          throw error;
        });
      } catch (error) {
        // Network/5xx failures remain encrypted on-device for retry. Permanent
        // client errors and duplicate acknowledgements are removed.
        const apiError = getApiErrorDetails(error);
        if (!apiError || apiError.status >= 500) continue;
        await deleteEncryptedQueueItem(item.id).catch(() => {
          testFallbackQueue = testFallbackQueue.filter((entry) => entry.id !== item.id);
        });
      }
    }
    const remaining = await loadQueue(authState.user.uid);
    set({ pendingCount: remaining.length, hydratedUserId: authState.user.uid });
  },
  clearQueue: () => {
    const userId = useAuthStore.getState().user?.uid;
    testFallbackQueue = userId ? testFallbackQueue.filter((item) => item.userId !== userId) : [];
    void clearEncryptedQueue(userId).catch(() => undefined);
    set({ pendingCount: 0, hydratedUserId: userId ?? null });
  },
  clearQueueForUser: async (userId) => {
    testFallbackQueue = testFallbackQueue.filter((item) => item.userId !== userId);
    await clearEncryptedQueue(userId).catch((error) => {
      if (!secureStorageUnavailable(error)) throw error;
    });
    set({ pendingCount: 0, hydratedUserId: null });
  },
}));
