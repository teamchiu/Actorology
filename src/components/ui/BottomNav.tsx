import { useLocation, useNavigate } from 'react-router-dom';
import { ClipboardCheck, HeartPulse, LayoutDashboard, LineChart, Settings } from 'lucide-react';
import { useI18nStore } from '../../i18n';

const TABS = [
  { path: '/me/today', icon: LayoutDashboard, label: { ko: '오늘', en: 'Today' } },
  { path: '/me/checkin', icon: ClipboardCheck, label: { ko: '체크', en: 'Check' } },
  { path: '/me/trends', icon: LineChart, label: { ko: '변화', en: 'Trends' } },
  { path: '/me/health', icon: HeartPulse, label: { ko: '건강', en: 'Health' } },
  { path: '/me/settings', icon: Settings, label: { ko: '설정', en: 'Settings' } },
] as const;

export default function BottomNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const lang = useI18nStore((state) => state.lang);

  return (
    <nav className="chiu-bottom-nav" aria-label="배우 하단 메뉴">
      <div 
        className="chiu-bottom-nav__inner" 
        style={{ 
          gridTemplateColumns: `repeat(${TABS.length}, minmax(0, 1fr))`,
          backdropFilter: 'blur(24px) saturate(180%)',
          WebkitBackdropFilter: 'blur(24px) saturate(180%)',
        }}
      >
        {TABS.map((tab) => {
          const active = location.pathname === tab.path;
          const Icon = tab.icon;
          return (
            <button
              key={tab.path}
              type="button"
              onClick={() => navigate(tab.path)}
              className={`chiu-nav-item${active ? ' is-active' : ''}`}
              aria-current={active ? 'page' : undefined}
              style={{
                transition: 'transform 120ms cubic-bezier(0.16, 1, 0.3, 1), opacity 150ms ease',
              }}
            >
              <div 
                className="chiu-nav-item__icon-wrapper"
                style={{
                  transform: active ? 'scale(1.12)' : 'scale(1)',
                  transition: 'transform 200ms cubic-bezier(0.16, 1, 0.3, 1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon size={20} strokeWidth={active ? 2.5 : 1.8} />
              </div>
              <span style={{ fontWeight: active ? 700 : 500 }}>{tab.label[lang]}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

