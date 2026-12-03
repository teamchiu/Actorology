import { Link, useLocation } from 'react-router-dom';
import { ClipboardList, LayoutDashboard, Settings, ShieldCheck, Users } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';

type NavItem = {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
};

const adminNavItems: NavItem[] = [
  { to: '/staff', label: '모니터', icon: LayoutDashboard, exact: true },
  { to: '/admin/members', label: '멤버', icon: Users, exact: true },
  { to: '/staff/report', label: '리포트', icon: ClipboardList, exact: true },
  { to: '/admin/control-center', label: '관리 센터', icon: ShieldCheck, exact: true },
  { to: '/admin/settings', label: '설정', icon: Settings, exact: true },
];

const staffNavItems: NavItem[] = [
  { to: '/staff', label: '모니터', icon: LayoutDashboard, exact: true },
  { to: '/staff/members', label: '멤버', icon: Users, exact: true },
  { to: '/staff/report', label: '리포트', icon: ClipboardList, exact: true },
  { to: '/me/settings', label: '설정', icon: Settings, exact: true },
];

function isActiveRoute(pathname: string, item: NavItem) {
  return item.exact ? pathname === item.to : pathname.startsWith(item.to);
}

export default function AdminTopNav() {
  const location = useLocation();
  const role = useAuthStore((state) => state.profile?.role);
  const displayName = useAuthStore((state) => state.profile?.displayName || state.profile?.email || 'TEAM CHIU');
  const isAdmin = role === 'admin';
  const navItems = isAdmin ? adminNavItems : staffNavItems;
  const roleLabel = isAdmin ? '관리자' : 'TEAM CHIU';

  return (
    <>
      <header 
        className="chiu-top-nav"
        style={{
          backdropFilter: 'blur(24px) saturate(180%)',
          WebkitBackdropFilter: 'blur(24px) saturate(180%)',
        }}
      >
        <div className="chiu-top-nav__inner">
          <div className="chiu-top-nav__brand">
            <div className="chiu-mark">+</div>
            <div>
              <p className="chiu-brand-title">ACTOROLOGY</p>
              <p className="chiu-brand-subtitle">
                SCENE READY · {displayName} · {roleLabel}
              </p>
            </div>
          </div>

          <nav className="chiu-top-nav__links" aria-label="운영 메뉴">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActiveRoute(location.pathname, item);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`chiu-top-nav__link${active ? ' is-active' : ''}`}
                  aria-current={active ? 'page' : undefined}
                  style={{
                    transition: 'all 150ms cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                >
                  <Icon size={17} strokeWidth={active ? 2.5 : 1.8} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <nav className="chiu-bottom-nav ops-bottom-nav" aria-label="운영 하단 메뉴">
        <div
          className="chiu-bottom-nav__inner"
          style={{ 
            gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))`,
            backdropFilter: 'blur(24px) saturate(180%)',
            WebkitBackdropFilter: 'blur(24px) saturate(180%)',
          }}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActiveRoute(location.pathname, item);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`chiu-nav-item${active ? ' is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
                style={{
                  transition: 'transform 120ms cubic-bezier(0.16, 1, 0.3, 1), opacity 150ms ease',
                }}
              >
                <div style={{
                  transform: active ? 'scale(1.12)' : 'scale(1)',
                  transition: 'transform 200ms cubic-bezier(0.16, 1, 0.3, 1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <Icon size={20} strokeWidth={active ? 2.5 : 1.8} />
                </div>
                <span style={{ fontWeight: active ? 700 : 500 }}>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
