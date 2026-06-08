import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { HeartPulse, LayoutDashboard, TrendingUp, Settings } from 'lucide-react';

const TABS = [
  { path: '/me/today', icon: LayoutDashboard, label: '오늘' },
  { path: '/me/trends', icon: TrendingUp, label: '개인' },
  { path: '/me/health', icon: HeartPulse, label: '건강' },
  { path: '/me/settings', icon: Settings, label: '설정' },
] as const;

export default function BottomNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const activeIdx = TABS.findIndex(t => t.path === location.pathname);

  return (
    <div className="bottom-nav" style={{ minHeight: 76 }}>
      <div style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${TABS.length}, 1fr)`,
        gap: 8,
        alignItems: 'center',
        padding: '10px 14px 12px',
        position: 'relative',
      }}>
        <AnimatePresence initial={false}>
          {activeIdx >= 0 && (
            <motion.div
              key={activeIdx}
              layoutId="nav-rail"
              transition={{ type: 'spring', damping: 32, stiffness: 360 }}
              style={{
                position: 'absolute',
                left: `calc(${(activeIdx / TABS.length) * 100}% + 14px + 4px)`,
                bottom: 7,
                width: `calc(${100 / TABS.length}% - 28px)`,
                height: 3,
                borderRadius: 999,
                background: 'rgba(248,247,243,0.9)',
                boxShadow: '0 0 14px rgba(248,247,243,0.2)',
              }}
            />
          )}
        </AnimatePresence>

        {TABS.map((tab) => {
          const isActive = location.pathname === tab.path;
          const Icon = tab.icon;

          return (
            <motion.button
              key={tab.path}
              whileTap={{ scale: 0.96 }}
              onClick={() => navigate(tab.path)}
              className={`tactile-control ${isActive ? 'is-active' : ''}`}
              aria-current={isActive ? 'page' : undefined}
              style={{
                height: 52,
                border: 'none',
                display: 'grid',
                placeItems: 'center',
                gridTemplateRows: '20px 15px',
                gap: 4,
                cursor: 'pointer',
                position: 'relative',
                padding: '8px 0',
              }}
            >
              <Icon
                size={18}
                strokeWidth={isActive ? 2.35 : 1.8}
                color={isActive ? '#F8F7F3' : 'rgba(248,247,243,0.42)'}
                style={{
                  transition: 'color 0.2s ease, stroke-width 0.2s ease',
                }}
              />
              <span style={{
                fontFamily: "'Outfit', -apple-system, BlinkMacSystemFont, sans-serif",
                fontSize: 11,
                fontWeight: 800,
                color: isActive ? '#F8F7F3' : 'rgba(248,247,243,0.38)',
                transition: 'color 0.2s ease',
              }}>
                {tab.label}
              </span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
