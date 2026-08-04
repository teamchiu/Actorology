import { useEffect, useRef } from 'react';
import { useAuthStore } from '../stores/useAuthStore';
import { setPrivacyShield } from '../utils/privacyShield';

const BACKGROUND_LOCK_TIMEOUT_MS = 5 * 60 * 1000;
const IDLE_LOCK_TIMEOUT_MS = 10 * 60 * 1000;

export const useAppLifecycle = () => {
  const lock = useAuthStore((state) => state.lock);
  const user = useAuthStore((state) => state.user);
  const isLocked = useAuthStore((state) => state.isLocked);
  const timerRef = useRef<ReturnType<typeof window.setTimeout> | null>(null);
  const idleTimerRef = useRef<ReturnType<typeof window.setTimeout> | null>(null);
  
  // 5 minutes background lock — only on actual page hide, NOT on blur

  useEffect(() => {
    const resetIdleTimer = () => {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      if (!useAuthStore.getState().user || useAuthStore.getState().isLocked) return;
      idleTimerRef.current = setTimeout(() => {
        setPrivacyShield(true);
        lock();
      }, IDLE_LOCK_TIMEOUT_MS);
    };
    const handleHidden = () => {
      setPrivacyShield(true);
      if (!timerRef.current) {
        timerRef.current = setTimeout(() => {
          lock();
        }, BACKGROUND_LOCK_TIMEOUT_MS);
      }
    };

    const handleVisible = () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (!useAuthStore.getState().isLocked) {
        setPrivacyShield(false);
        resetIdleTimer();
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
    window.addEventListener('pointerdown', resetIdleTimer, { passive: true });
    window.addEventListener('keydown', resetIdleTimer);
    window.addEventListener('touchstart', resetIdleTimer, { passive: true });
    resetIdleTimer();

    return () => {
      window.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handleHidden);
      window.removeEventListener('pointerdown', resetIdleTimer);
      window.removeEventListener('keydown', resetIdleTimer);
      window.removeEventListener('touchstart', resetIdleTimer);
      if (timerRef.current) clearTimeout(timerRef.current);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, [isLocked, lock, user]);
};
