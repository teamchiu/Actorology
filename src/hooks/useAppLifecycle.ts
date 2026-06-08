import { useEffect, useRef } from 'react';
import { useAuthStore } from '../stores/useAuthStore';
import { setPrivacyShield } from '../utils/privacyShield';

export const useAppLifecycle = () => {
  const { lock } = useAuthStore();
  const timerRef = useRef<ReturnType<typeof window.setTimeout> | null>(null);
  
  // 5 minutes background lock — only on actual page hide, NOT on blur
  const LOCK_TIMEOUT_MS = 300000;

  useEffect(() => {
    const handleHidden = () => {
      setPrivacyShield(true);
      if (!timerRef.current) {
        timerRef.current = setTimeout(() => {
          lock();
        }, LOCK_TIMEOUT_MS);
      }
    };

    const handleVisible = () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (!useAuthStore.getState().isLocked) {
        setPrivacyShield(false);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        handleHidden();
      } else {
        handleVisible();
      }
    };

    // CRITICAL FIX: Do NOT attach blur/focus — these fire on every button click
    // and were causing the auth flow to trigger privacy shield mid-authentication.
    window.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handleHidden);

    return () => {
      window.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handleHidden);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);
};
