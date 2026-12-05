import { useLocation, useNavigate } from 'react-router-dom';
import { ClipboardCheck, HeartPulse, LayoutDashboard, LineChart, Settings } from 'lucide-react';
import { useSettingsStore } from '../../stores/useSettingsStore';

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
  const lang = useSettingsStore((state) => state.lang);

  return (
    <nav className={location.pathname === '/me/today' ? 'chiu-bottom-nav chiu-bottom-nav--today' : 'chiu-bottom-nav'}
      aria-label={lang === 'ko' ? '배우 하단 메뉴' : 'Actor navigation'}>
      <div 
        className="chiu-bottom-nav__inner" 
        style={{ 
          gridTemplateColumns: `repeat(${TABS.length}, minmax(0, 1fr))`,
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
            >
              <div 
                className="chiu-nav-item__icon-wrapper"
                style={{
                  transform: active ? 'scale(1.12)' : 'scale(1)',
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

