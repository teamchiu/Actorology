import { create } from 'zustand';
import { useAuthStore } from './useAuthStore';
import { encryptString, decryptString } from '../utils/secureStorage';
import { firebaseService } from '../services/firebaseService';

interface OfflineQueueStore {
  enqueue: (payload: any) => Promise<void>;
  flushQueue: () => Promise<void>;
}

export const useOfflineQueueStore = create<OfflineQueueStore>(() => ({
  enqueue: async (payload) => {
    const queue = JSON.parse(localStorage.getItem('offlineQueue') || '[]');
    const encrypted = await encryptString(JSON.stringify(payload));
    queue.push(encrypted);
    localStorage.setItem('offlineQueue', JSON.stringify(queue));
  },
  flushQueue: async () => {
    if (useAuthStore.getState().isLocked) return;
    const role = useAuthStore.getState().profile?.role || 'actor';
    if (role !== 'actor') {
      localStorage.setItem('offlineQueue', JSON.stringify([]));
      console.warn('[OfflineSync] Cleared queued checkins for non-actor role:', role);
      return;
    }

    const queueStr = localStorage.getItem('offlineQueue');
    if (!queueStr) return;

    let queue: string[] = [];
    try {
      queue = JSON.parse(queueStr);
    } catch {
      localStorage.setItem('offlineQueue', JSON.stringify([]));
      return;
    }

    if (queue.length === 0) return;

    const remainingQueue: string[] = [];

    for (const encryptedPayload of queue) {
      try {
        const decryptedStr = await decryptString(encryptedPayload);
        const payload = JSON.parse(decryptedStr);
        
        await firebaseService.saveCheckin(
          payload.userId,
          payload.date,
          payload.answers,
          payload.metrics,
          payload.productionId
        );
        console.log('[OfflineSync] Flushed checkin for:', payload.userId, 'on:', payload.date);
      } catch (err) {
        console.error('[OfflineSync] Flashing queue item failed, keeping in queue:', err);
        remainingQueue.push(encryptedPayload);
      }
    }

    localStorage.setItem('offlineQueue', JSON.stringify(remainingQueue));
  }
}));
