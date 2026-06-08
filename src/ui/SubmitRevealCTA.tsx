import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2 } from 'lucide-react';

interface SubmitRevealCTAProps {
  onSubmit: () => void;
  disabled: boolean;
}

export function SubmitRevealCTA({ onSubmit, disabled }: SubmitRevealCTAProps) {
  const [isVisible, setIsVisible] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Immediately visible if page is not scrollable
    const checkScrollable = () => {
      const isScrollable = document.documentElement.scrollHeight > window.innerHeight + 10;
      if (!isScrollable) setIsVisible(true);
    };

    checkScrollable();
    window.addEventListener('resize', checkScrollable);

    // Guard: IntersectionObserver may not exist in test/old browser environments
    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return () => window.removeEventListener('resize', checkScrollable);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) setIsVisible(true);
      },
      { threshold: 0.1 }
    );

    const sentinel = sentinelRef.current;
    if (sentinel) observer.observe(sentinel);

    return () => {
      window.removeEventListener('resize', checkScrollable);
      observer.disconnect();
    };
  }, []);

  return (
    <>
      <div ref={sentinelRef} style={{ height: 16, width: '100%' }} />

      <AnimatePresence>
        {isVisible && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ type: 'spring', damping: 26, stiffness: 220 }}
            style={{
              position: 'fixed',
              bottom: 0,
              left: 0,
              right: 0,
              padding: '20px 24px',
              paddingBottom: `calc(20px + env(safe-area-inset-bottom, 0px))`,
              zIndex: 100,
              display: 'flex',
              justifyContent: 'center',
            }}
          >
            {/* Frosted background */}
            <div style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(to top, rgba(6,7,10,0.98) 60%, transparent 100%)',
              pointerEvents: 'none',
            }} />

            <motion.button
              whileHover={!disabled ? { scale: 1.015, y: -2 } : {}}
              whileTap={!disabled ? { scale: 0.97 } : {}}
              onPointerDown={() => {
                if (!disabled) {
                  if (navigator.vibrate) navigator.vibrate([15, 30, 15]);
                  onSubmit();
                }
              }}
              disabled={disabled}
              style={{
                position: 'relative',
                width: '100%',
                maxWidth: 400,
                height: 60,
                borderRadius: 18,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                cursor: disabled ? 'not-allowed' : 'pointer',
                overflow: 'hidden',
                fontFamily: "'Outfit', sans-serif",
                fontWeight: 800,
                fontSize: 13,
                letterSpacing: '0.18em',
                transition: 'opacity 0.3s ease',
                ...(disabled ? {
                  background: 'rgba(255,255,255,0.04)',
                  color: 'rgba(255,255,255,0.22)',
                  border: '1px solid rgba(255,255,255,0.06)',
                } : {
                  background: 'linear-gradient(135deg, #A78BFA 0%, #7C3AED 100%)',
                  color: '#ffffff',
                  boxShadow: '0 4px 30px rgba(124, 58, 237, 0.4), 0 0 60px rgba(124, 58, 237, 0.15)',
                  border: 'none',
                })
              }}
            >
              {/* Energy scan animation when active */}
              {!disabled && (
                <motion.div
                  animate={{ x: ['-120%', '120%'] }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: 'linear', repeatDelay: 0.5 }}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.15) 50%, transparent 100%)',
                    pointerEvents: 'none',
                  }}
                />
              )}

              <span style={{ position: 'relative', zIndex: 1 }}>
                {disabled ? '항목을 선택해 주세요' : 'CALLTIME SUBMITTED'}
              </span>
              {!disabled && (
                <motion.div
                  initial={{ scale: 0, rotate: -90 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', damping: 14, stiffness: 200 }}
                  style={{ position: 'relative', zIndex: 1, display: 'flex' }}
                >
                  <CheckCircle2 size={17} />
                </motion.div>
              )}
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
