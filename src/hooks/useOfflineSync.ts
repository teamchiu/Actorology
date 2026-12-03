import { useEffect } from 'react';
import { useAuthStore } from '../stores/useAuthStore';
import { useOfflineQueueStore } from '../stores/useOfflineQueueStore';

export const useOfflineSync = () => {
  const isLocked = useAuthStore((state) => state.isLocked);
  const user = useAuthStore((state) => state.user);
  const contextSource = useAuthStore((state) => state.contextSource);
  const flushQueue = useOfflineQueueStore((state) => state.flushQueue);
  const hydrate = useOfflineQueueStore((state) => state.hydrate);

  useEffect(() => {
    if (user && contextSource !== 'BLOCKED') void hydrate(user.uid).catch(() => undefined);
  }, [hydrate, user, contextSource]);

  useEffect(() => {
    // Attempt flush when app becomes online
    const handleOnline = () => {
      if (navigator.onLine && !isLocked && user && contextSource !== 'BLOCKED') {
        console.log('[OfflineSync] Browser went online. Initiating queue flush...');
        void flushQueue().catch(() => undefined);
      }
    };

    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('online', handleOnline);
    };
  }, [isLocked, user, flushQueue, contextSource]);

  // Attempt flush when the app unlocks (isLocked changes to false) and user is authenticated
  useEffect(() => {
    if (!isLocked && user && navigator.onLine && contextSource !== 'BLOCKED') {
      console.log('[OfflineSync] App unlocked. Initiating queue flush...');
      void flushQueue().catch(() => undefined);
    }
  }, [isLocked, user, flushQueue, contextSource]);
};
