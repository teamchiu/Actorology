import { lazy, Suspense, useEffect, useRef, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';

import { AuthScreen } from './components/auth/AuthScreen';
import { AwaitingApproval } from './components/auth/AwaitingApproval';
import AdminTopNav from './components/ui/AdminTopNav';
import BottomNav from './components/ui/BottomNav';
import AppUpdatePrompt from './components/ui/AppUpdatePrompt';
import { useOfflineSync } from './hooks/useOfflineSync';
import { useAppLifecycle } from './hooks/useAppLifecycle';
import { useAuthStore } from './stores/useAuthStore';
import { useSettingsStore } from './stores/useSettingsStore';
import { useOfflineQueueStore } from './stores/useOfflineQueueStore';
import { setPrivacyShield } from './utils/privacyShield';
import { clearActorSessionCaches } from './utils/storage';
import './components/actor/actor-pilot.css';

const RitualFlow = lazy(() => import('./routes/me/flow'));
const ConsentScreen = lazy(() => import('./routes/me/consent'));
const CheckinPage = lazy(() => import('./routes/me/checkin'));
const TrendsPage = lazy(() => import('./routes/me/trends'));
const SettingsPage = lazy(() => import('./routes/me/settings'));
const MyHealthProfilePage = lazy(() => import('./routes/me/healthProfile'));
const StaffDashboard = lazy(() => import('./routes/staff/dashboard'));
const StaffActorDetailPage = lazy(() => import('./routes/staff/actorDetail'));
const StaffActorHealthProfile = lazy(() => import('./routes/staff/healthProfile'));
const StaffReportPage = lazy(() => import('./routes/staff/report'));
const AdminMembersPage = lazy(() => import('./routes/admin/members'));
const AdminControlCenterPage = lazy(() => import('./routes/admin/controlCenter'));

function SystemBootLoader() {
  return (
    <div className="system-boot-loader">
      <div className="system-boot-loader__ring" aria-hidden="true" />
      <div className="system-boot-loader__key" aria-hidden="true">
        <span>+</span>
        <strong>연결</strong>
      </div>
      <p className="system-boot-loader__eyebrow">TEAM CHIU</p>
      <h3>시스템 연결 중...</h3>
      <p>보안 세션과 현장 데이터를 확인하고 있습니다.</p>
      <div className="system-boot-loader__log">
        <span>안전하게 연결하고 있습니다.</span>
      </div>
    </div>
  );
}

function routeForRole(role?: string) {
  if (role === 'admin') return '/staff';
  if (role === 'staff' || role === 'trainer') return '/staff';
  return '/me/today';
}

function AuthGuard({ children, roles }: { children: ReactNode; roles: string[] }) {
  const location = useLocation();
  const source = useAuthStore(state => state.contextSource);
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const loading = useAuthStore((state) => state.loading);

  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (source === 'OFFLINE_VERIFIED_CONTEXT' && !['/me/today', '/me/checkin'].includes(location.pathname)) {
    return <Navigate to="/me/today" replace />;
  }

  const userRole = profile?.role || 'actor';
  if (roles && !roles.includes(userRole)) {
    return <Navigate to={routeForRole(userRole)} replace />;
  }

  return <>{children}</>;
}

function NoProductionAccess() {
  return (
    <div className="production-access-empty">
      <div>
        <h2>프로덕션 접근 권한이 필요합니다.</h2>
        <p>이 계정은 아직 참여 프로덕션에 배정되지 않았습니다. 관리자에게 프로덕션 멤버 등록을 요청해 주세요.</p>
      </div>
    </div>
  );
}

function SessionLockScreen() {
  const logout = useAuthStore((state) => state.logout);

  useEffect(() => {
    setPrivacyShield(false);
    const buttonElement = document.getElementById('session-lock-action-btn');
    buttonElement?.focus();
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const buttonElement = document.getElementById('session-lock-action-btn');
      buttonElement?.focus();
    }
  };

  return (
    <div
      className="session-lock-screen"
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-lock-title"
      onKeyDown={handleKeyDown}
    >
      <div className="session-lock-card">
        <div className="session-lock-mark" aria-hidden="true">+</div>
        <p>개인정보 보호</p>
        <h1 id="session-lock-title">화면이 잠겼어요</h1>
        <span>다시 사용하려면 본인 확인이 필요합니다.</span>
        <button
          id="session-lock-action-btn"
          type="button"
          className="chiu-primary-btn"
          onClick={() => logout()}
        >
          다시 로그인
        </button>
      </div>
    </div>
  );
}

function AppShell() {
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const loading = useAuthStore((state) => state.loading);
  const isLocked = useAuthStore((state) => state.isLocked);
  const contextSource = useAuthStore((state) => state.contextSource);

  const theme = useSettingsStore((state) => state.theme);
  const activeProductionId = useSettingsStore((state) => state.activeProductionId);
  const setActiveProductionId = useSettingsStore((state) => state.setActiveProductionId);
  const previousProductionId = useRef(activeProductionId);

  useOfflineSync();
  useAppLifecycle();
  const location = useLocation();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const previous = previousProductionId.current;
    previousProductionId.current = activeProductionId;
    if (!user || previous === activeProductionId) return;
    clearActorSessionCaches(user.uid, previous);
    // Initial/bootstrap alignment is not an actor-initiated production switch.
    // Keep encrypted Morning records recoverable; their own scope guards apply.
    if (previous === profile?.activeProductionId && activeProductionId !== profile.activeProductionId) {
      void useOfflineQueueStore.getState().clearQueueForUser(user.uid);
    }
  }, [activeProductionId, user, profile?.activeProductionId]);

  useEffect(() => {
    if (!profile?.activeProductionId) return;
    if (profile.role === 'admin' || profile.role === 'staff' || profile.role === 'trainer') return;
    if (!profile.productionIds?.includes(activeProductionId) && activeProductionId !== profile.activeProductionId) {
      setActiveProductionId(profile.activeProductionId);
    }
  }, [profile?.role, profile?.activeProductionId, profile?.productionIds, activeProductionId, setActiveProductionId]);

  // An installed but unverified offline shell cannot finish online bootstrap.
  // Show first-setup guidance immediately; never invent actor context.
  if (!navigator.onLine && !user) return (
    <main className="actor-pilot"><div className="actor-pilot__page"><h1>연결을 확인해 주세요</h1>
      <p role="status">처음 사용하려면 인터넷 연결이 필요해요.</p>
      <button className="actor-pilot__primary" onClick={() => window.location.reload()}>다시 확인</button>
    </div></main>
  );
  if (loading) return <SystemBootLoader />;
  if (user && isLocked) return <SessionLockScreen />;
  if ((!navigator.onLine && !user) || contextSource === 'BLOCKED') return (
    <main className="actor-pilot"><div className="actor-pilot__page"><h1>연결을 확인해 주세요</h1>
      <p role="status">{!navigator.onLine ? '처음 사용하려면 인터넷 연결이 필요해요.' : '배우·작품·동의 상태를 다시 확인해야 해요. 기기에 보관한 답변은 유지됩니다.'}</p>
      <button className="actor-pilot__primary" onClick={() => window.location.reload()}>다시 확인</button>
    </div></main>
  );

  const userRole = profile?.role || 'actor';
  const isOpsRole = userRole === 'admin' || userRole === 'staff' || userRole === 'trainer';
  const hasProductionAccess = isOpsRole || (!!profile?.activeProductionId && !!profile?.productionIds?.includes(profile.activeProductionId));
  const defaultRoute = routeForRole(profile?.role);

  return (
    <AnimatePresence mode="wait">
      {!user ? (
        <AuthScreen />
      ) : profile?.status === 'pending' ? (
        <div className="pending-approval-shell">
          <AwaitingApproval />
        </div>
      ) : profile?.status === 'approved' && !hasProductionAccess ? (
        <NoProductionAccess />
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
          className="app-container"
        >
          <div className="app-void-bg" />

          <div className="app-frame">
            {isOpsRole && location.pathname !== '/staff' && <AdminTopNav />}

            <div className={isOpsRole && location.pathname !== '/staff' ? 'app-main with-ops-nav' : 'app-main'}>
              <Suspense fallback={<SystemBootLoader />}>
                <Routes>
                  <Route path="/me/today" element={<AuthGuard roles={['actor']}><RitualFlow /></AuthGuard>} />
                  <Route path="/me/consent" element={<AuthGuard roles={['actor']}><ConsentScreen /></AuthGuard>} />
                  <Route path="/me/checkin" element={<AuthGuard roles={['actor']}><CheckinPage /></AuthGuard>} />
                  <Route path="/me/trends" element={<AuthGuard roles={['actor']}><TrendsPage /></AuthGuard>} />
                  <Route path="/me/health" element={<AuthGuard roles={['actor']}><MyHealthProfilePage /></AuthGuard>} />
                  <Route path="/me/settings" element={<AuthGuard roles={['actor', 'staff', 'trainer', 'admin']}><SettingsPage /></AuthGuard>} />

                  <Route path="/staff" element={<AuthGuard roles={['staff', 'trainer', 'admin']}><StaffDashboard /></AuthGuard>} />
                  <Route path="/staff/report" element={<AuthGuard roles={['staff', 'trainer', 'admin']}><StaffReportPage /></AuthGuard>} />
                  <Route path="/staff/actor/:actorId" element={<AuthGuard roles={['staff', 'trainer', 'admin']}><StaffActorDetailPage /></AuthGuard>} />
                  <Route path="/staff/actor/:actorId/health" element={<AuthGuard roles={['admin']}><StaffActorHealthProfile /></AuthGuard>} />
                  <Route path="/staff/members" element={<AuthGuard roles={['staff', 'trainer', 'admin']}><AdminMembersPage /></AuthGuard>} />
                  <Route path="/admin" element={<AuthGuard roles={['admin']}><Navigate to="/staff" replace /></AuthGuard>} />
                  <Route path="/admin/members" element={<AuthGuard roles={['admin']}><AdminMembersPage /></AuthGuard>} />
                  <Route path="/admin/control-center" element={<AuthGuard roles={['admin']}><AdminControlCenterPage /></AuthGuard>} />
                  <Route path="/admin/settings" element={<AuthGuard roles={['admin']}><SettingsPage /></AuthGuard>} />

                  <Route path="/login" element={<Navigate to="/" replace />} />
                  <Route path="/me" element={<Navigate to="/me/today" replace />} />
                  <Route path="/" element={<Navigate to={defaultRoute} replace />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </div>

            {userRole === 'actor' && location.pathname !== '/me/consent' && location.pathname !== '/me/checkin' && <BottomNav />}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppUpdatePrompt />
      <AppShell />
    </BrowserRouter>
  );
}

export default App;
