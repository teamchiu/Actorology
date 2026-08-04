import { useEffect } from 'react';
import { useAuthStore } from '../stores/useAuthStore';
import { useOfflineQueueStore } from '../stores/useOfflineQueueStore';

export const useOfflineSync = () => {
  const isLocked = useAuthStore((state) => state.isLocked);
  const user = useAuthStore((state) => state.user);
  const flushQueue = useOfflineQueueStore((state) => state.flushQueue);
  const hydrate = useOfflineQueueStore((state) => state.hydrate);

  useEffect(() => {
    if (user) void hydrate(user.uid);
  }, [hydrate, user]);

  useEffect(() => {
    // Attempt flush when app becomes online
    const handleOnline = () => {
      if (navigator.onLine && !isLocked && user) {
        console.log('[OfflineSync] Browser went online. Initiating queue flush...');
        flushQueue();
      }
    };

    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('online', handleOnline);
    };
  }, [isLocked, user, flushQueue]);

  // Attempt flush when the app unlocks (isLocked changes to false) and user is authenticated
  useEffect(() => {
    if (!isLocked && user && navigator.onLine) {
      console.log('[OfflineSync] App unlocked. Initiating queue flush...');
      flushQueue();
    }
  }, [isLocked, user, flushQueue]);
};
