import { NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ClipboardList,
  LayoutDashboard,
  Settings,
  Users,
} from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';

const adminNavItems = [
  { to: '/admin', label: '모니터', icon: LayoutDashboard, exact: true },
  { to: '/admin/members', label: '멤버', icon: Users },
  { to: '/staff/report', label: '리포트', icon: ClipboardList },
  { to: '/admin/settings', label: '설정', icon: Settings },
];

const staffNavItems = [
  { to: '/staff', label: '모니터', icon: LayoutDashboard, exact: true },
  { to: '/staff/report', label: '리포트', icon: ClipboardList },
  { to: '/me/settings', label: '설정', icon: Settings },
];

const isActiveRoute = (pathname: string, item: { to: string; exact?: boolean }) =>
  item.exact ? pathname === item.to : pathname.startsWith(item.to);

function AdminTopNav() {
  const location = useLocation();
  const { profile } = useAuthStore();
  const isAdmin = profile?.role === 'admin';
  const navItems = isAdmin ? adminNavItems : staffNavItems;
  const activeIndex = navItems.findIndex((item) => isActiveRoute(location.pathname, item));
  const roleLabel = isAdmin ? '관리자' : '스태프';
  const displayName = profile?.displayName || profile?.email || 'ACTOROLOGY';

  return (
    <>
      <header
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 210,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: 430,
            margin: '0 auto',
            minHeight: 60,
            padding: '10px 14px 8px',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            background: 'rgba(8, 8, 10, 0.78)',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            backdropFilter: 'blur(18px)',
            boxShadow: '0 14px 34px rgba(0, 0, 0, 0.24)',
          }}
        >
          <div
            aria-hidden="true"
            style={{
              width: 40,
              height: 40,
              borderRadius: 10,
              display: 'grid',
              placeItems: 'center',
              color: '#f5f3ec',
              fontSize: 18,
              fontWeight: 900,
              background: 'linear-gradient(180deg, rgba(255,255,255,0.18), rgba(255,255,255,0.06))',
              border: '1px solid rgba(255, 255, 255, 0.16)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.14)',
            }}
          >
            A
          </div>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                color: '#f8f8f8',
                fontSize: 15,
                fontWeight: 900,
                letterSpacing: 0,
                lineHeight: 1.05,
              }}
            >
              ACTOROLOGY
            </div>
            <div
              style={{
                marginTop: 4,
                color: 'rgba(255,255,255,0.48)',
                fontSize: 11,
                fontWeight: 700,
                lineHeight: 1.2,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                maxWidth: 270,
              }}
            >
              {displayName} · {roleLabel}
            </div>
          </div>
        </div>
      </header>

      <nav className="bottom-nav" style={{ zIndex: 210 }}>
        <div
          style={{
            width: '100%',
            maxWidth: 430,
            margin: '0 auto',
            padding: '9px 12px 11px',
            display: 'grid',
            gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))`,
            gap: 7,
            position: 'relative',
          }}
        >
          <AnimatePresence>
            {activeIndex >= 0 && (
              <motion.div
                layoutId="admin-bottom-nav-active"
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                style={{
                  position: 'absolute',
                  top: 9,
                  bottom: 11,
                  left: `calc(12px + ((100% - 24px - ${7 * (navItems.length - 1)}px) / ${navItems.length} + 7px) * ${activeIndex})`,
                  width: `calc((100% - 24px - ${7 * (navItems.length - 1)}px) / ${navItems.length})`,
                  borderRadius: 12,
                  background: 'linear-gradient(180deg, rgba(255,255,255,0.16), rgba(255,255,255,0.07))',
                  border: '1px solid rgba(255, 255, 255, 0.16)',
                  boxShadow: '0 10px 22px rgba(0, 0, 0, 0.24), inset 0 1px 0 rgba(255,255,255,0.1)',
                }}
              />
            )}
          </AnimatePresence>

          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActiveRoute(location.pathname, item);

            return (
              <NavLink
                key={item.to}
                to={item.to}
                style={{
                  position: 'relative',
                  zIndex: 1,
                  textDecoration: 'none',
                  minWidth: 0,
                }}
              >
                <motion.div
                  whileTap={{ scale: 0.96 }}
                  aria-current={active ? 'page' : undefined}
                  style={{
                    height: 54,
                    borderRadius: 12,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 4,
                    color: active ? '#ffffff' : 'rgba(255,255,255,0.45)',
                    transition: 'color 160ms ease',
                  }}
                >
                  <Icon
                    size={19}
                    strokeWidth={active ? 2.5 : 2}
                    style={{
                      filter: active ? 'drop-shadow(0 0 10px rgba(160, 220, 255, 0.32))' : 'none',
                    }}
                  />
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: active ? 900 : 800,
                      lineHeight: 1,
                      letterSpacing: 0,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {item.label}
                  </span>
                </motion.div>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </>
  );
}

export default AdminTopNav;
