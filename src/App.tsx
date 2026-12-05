import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';

import BottomNav from './components/ui/BottomNav';
import AppUpdatePrompt from './components/ui/AppUpdatePrompt';
import { useOfflineSync } from './hooks/useOfflineSync';
import { useAppLifecycle } from './hooks/useAppLifecycle';
import { startProfileWatchAfterPaint, useAuthStore } from './stores/useAuthStore';
import { useSettingsStore } from './stores/useSettingsStore';
import { setPrivacyShield } from './utils/privacyShield';
import { clearActorSessionCaches } from './utils/storage';
import { TodayAccessLoading, TodayFrame } from './components/dashboard/TodayFrame';

const AuthScreen = lazy(() => import('./components/auth/AuthScreen').then(module => ({ default: module.AuthScreen })));
const ExtendedRouteFrame = lazy(async () => {
  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap';
  document.head.append(stylesheet);
  const [, { MotionConfig }] = await Promise.all([import('./styles/protocol.css?extended'), import('framer-motion')]);
  return { default: ({ children }: { children: ReactNode }) => <MotionConfig reducedMotion="user">{children}</MotionConfig> };
});
const AwaitingApproval = lazy(() => import('./components/auth/AwaitingApproval').then(module => ({ default: module.AwaitingApproval })));
const AdminTopNav = lazy(() => import('./components/ui/AdminTopNav'));
let todayImport: Promise<typeof import('./routes/me/flow')> | undefined;
let checkinImport: Promise<typeof import('./features/checkin/CheckinWizard')> | undefined;
const loadToday = () => todayImport ??= import('./routes/me/flow');
const loadCheckin = () => checkinImport ??= import('./features/checkin/CheckinWizard');
const RitualFlow = lazy(loadToday);
const ConsentScreen = lazy(() => import('./routes/me/consent'));
const CheckinPage = lazy(loadCheckin);
const TrendsPage = lazy(() => import('./routes/me/trends'));
const SettingsPage = lazy(() => import('./routes/me/settings'));
const MyHealthProfilePage = lazy(() => import('./routes/me/healthProfile'));
const StaffDashboard = lazy(() => import('./routes/staff/dashboard'));
const StaffActorDetailPage = lazy(() => import('./routes/staff/actorDetail'));
const StaffActorHealthProfile = lazy(() => import('./routes/staff/healthProfile'));
const StaffReportPage = lazy(() => import('./routes/staff/report'));
const AdminMembersPage = lazy(() => import('./routes/admin/members'));
const AdminControlCenterPage = lazy(() => import('./routes/admin/controlCenter'));

if (import.meta.env.PROD) {
  const route = window.location.pathname;
  const load = route === '/me/today' ? loadToday : route === '/me/checkin' ? loadCheckin : undefined;
  // Only the public UI module loads here. The scope guard still gates its mount and all reads.
  void load?.().catch(() => undefined);
}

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

function ActorRouteLoading({ pathname, lang }: { pathname: string; lang: 'ko' | 'en' }) {
  const ko = lang === 'ko';
  if (pathname !== '/me/checkin') return <SystemBootLoader />;
  return (
    <main className="actor-home-screen actor-vitality-root chiu-performance-today" lang={lang} aria-busy="true">
      <div className="actor-vitality-phone">
        <header className="actor-vitality-header">
          <div className="actor-vitality-brand">
            <span className="actor-vitality-subbrand">ACTOR VITALITY · TEAM CHIU</span>
            <h1 className="actor-vitality-title">{ko ? '아침 체크인' : 'Morning check-in'}</h1>
          </div>
        </header>
        <section className="actor-vitality-arc-hero">
          <div className="actor-vitality-state-card">
            <p role="status">{ko ? '접근 권한을 확인하고 있어요.' : 'Verifying access.'}</p>
            <div className="actor-pilot__skeleton" aria-hidden="true" />
          </div>
        </section>
      </div>
    </main>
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

function ProfileWatch() {
  const { pathname } = useLocation();
  useEffect(() => {
    const deferForInput = pathname === '/me/today' || pathname === '/me/checkin';
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => startProfileWatchAfterPaint(deferForInput, pathname === '/me/checkin'));
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname]);
  return null;
}

function SessionLockScreen() {
  const logout = useAuthStore((state) => state.logout);
  const reauthenticate = useAuthStore(state => state.reauthenticate);
  const email = useAuthStore(state => state.user?.email);
  const ko = useSettingsStore(state => state.lang) === 'ko';
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const passwordField = useRef<HTMLInputElement>(null);
  const signOutButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setPrivacyShield(false);
    (passwordField.current ?? signOutButton.current)?.focus();
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab') return;
    const first = passwordField.current ?? signOutButton.current;
    const last = signOutButton.current;
    if (e.shiftKey && document.activeElement === first || !e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      (e.shiftKey ? last : first)?.focus();
    }
  };
  async function unlock(event: FormEvent) {
    event.preventDefault();
    if (busy || !password) return;
    setBusy(true);
    setFailed(false);
    try { await reauthenticate(password); }
    catch { setFailed(true); }
    finally { setBusy(false); }
  }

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
        <p>{ko ? '개인정보 보호' : 'Privacy protection'}</p>
        <h1 id="session-lock-title">{ko ? '화면이 잠겼어요' : 'The screen is locked'}</h1>
        <span>{ko ? '다시 사용하려면 본인 확인이 필요합니다.' : 'Verify your identity to continue.'}</span>
        {email && <form className="session-lock-form" onSubmit={unlock}>
          <label htmlFor="session-lock-password">{ko ? '비밀번호' : 'Password'}</label>
          <input ref={passwordField} id="session-lock-password" type="password" autoComplete="current-password"
            required value={password} onChange={event => setPassword(event.target.value)} />
          {failed && <p role="alert">{ko ? '본인 확인에 실패했어요. 연결과 비밀번호를 확인해 주세요.'
            : 'Identity could not be verified. Check your connection and password.'}</p>}
          <button id="session-lock-action-btn" type="submit" className="chiu-primary-btn" disabled={busy}>
            {busy ? (ko ? '확인 중…' : 'Verifying…') : (ko ? '잠금 해제' : 'Unlock')}
          </button>
        </form>}
        <button ref={signOutButton} type="button" className="session-lock-signout" onClick={() => void logout()}>
          {ko ? '로그아웃' : 'Sign out'}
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
  const lang = useSettingsStore(state => state.lang);
  const ko = lang === 'ko';

  const theme = useSettingsStore((state) => state.theme);
  const activeProductionId = useSettingsStore((state) => state.activeProductionId);
  const setActiveProductionId = useSettingsStore((state) => state.setActiveProductionId);
  const previousProductionId = useRef(activeProductionId);

  useOfflineSync();
  useAppLifecycle();
  const location = useLocation();
  const checkinRoute = location.pathname === '/me/checkin';

  useLayoutEffect(() => {
    document.documentElement.toggleAttribute('data-checkin-route', checkinRoute);
    return () => document.documentElement.removeAttribute('data-checkin-route');
  }, [checkinRoute]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const previous = previousProductionId.current;
    previousProductionId.current = activeProductionId;
    if (!user || previous === activeProductionId) return;
    clearActorSessionCaches(user.uid, previous);
  }, [activeProductionId, user]);

  useEffect(() => {
    if (contextSource === 'BLOCKED' || !profile?.activeProductionId) return;
    if (profile.role === 'admin' || profile.role === 'staff' || profile.role === 'trainer') return;
    if (!profile.productionIds?.includes(activeProductionId) && activeProductionId !== profile.activeProductionId) {
      setActiveProductionId(profile.activeProductionId);
    }
  }, [contextSource, profile?.role, profile?.activeProductionId, profile?.productionIds, activeProductionId, setActiveProductionId]);

  if ((!navigator.onLine && !user) || contextSource === 'BLOCKED') return (
    <main className="actor-pilot" lang={lang}><div className="actor-pilot__page"><h1>{ko ? '연결을 확인해 주세요' : 'Check your connection'}</h1>
      <p role="status">{!navigator.onLine && !user
        ? (ko ? '처음 사용하려면 인터넷 연결이 필요해요.' : 'An internet connection is needed for initial setup.')
        : (ko ? '배우·작품·동의 상태를 다시 확인해야 해요. 기기에 보관한 답변은 유지됩니다.'
          : 'Verify your account, production, and consent again. Answers saved on this device are retained.')}</p>
      <button className="actor-pilot__primary" onClick={() => window.location.reload()}>{ko ? '다시 확인' : 'Try again'}</button>
    </div></main>
  );
  const userRole = profile?.role || 'actor';
  const isOpsRole = userRole === 'admin' || userRole === 'staff' || userRole === 'trainer';
  const hasProductionAccess = isOpsRole || (!!profile?.activeProductionId && !!profile?.productionIds?.includes(profile.activeProductionId));
  const actorHome = location.pathname === '/me/today';
  const actorReady = Boolean(user && !isLocked && profile?.role === 'actor' && profile.status === 'approved' && hasProductionAccess);
  if (actorHome && (loading || actorReady)) return (
    <div className="app-container">
      <div className="app-void-bg" />
      <div className="app-frame">
        <div className="app-main">
          <TodayFrame lang={lang} busy={loading}>
            {loading ? <TodayAccessLoading lang={lang} /> : (
              <Suspense fallback={<TodayAccessLoading lang={lang} />}>
                <AuthGuard roles={['actor']}><RitualFlow embedded /></AuthGuard>
                <ProfileWatch />
              </Suspense>
            )}
          </TodayFrame>
        </div>
        {!loading && <BottomNav />}
      </div>
    </div>
  );
  if (loading) return <ActorRouteLoading pathname={location.pathname} lang={lang} />;
  if (user && isLocked) return <SessionLockScreen />;

  const defaultRoute = routeForRole(profile?.role);

  const needsExtendedStyles = !user || profile?.status !== 'approved' ||
    !['/', '/login', '/me', '/me/today', '/me/checkin'].includes(location.pathname);
  const shell = (
    <>
      {!user ? (
        <AuthScreen />
      ) : profile?.status === 'pending' ? (
        <div className="pending-approval-shell">
          <AwaitingApproval />
        </div>
      ) : profile?.status === 'approved' && !hasProductionAccess ? (
        <NoProductionAccess />
      ) : (
        <div className="app-container" data-checkin={checkinRoute || undefined}>
          {!checkinRoute && <div className="app-void-bg" />}

          <div className="app-frame">
            {isOpsRole && location.pathname !== '/staff' && <AdminTopNav />}

            <div className={isOpsRole && location.pathname !== '/staff' ? 'app-main with-ops-nav' : 'app-main'}>
              <Suspense fallback={<ActorRouteLoading pathname={location.pathname} lang={lang} />}>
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
                <ProfileWatch />
              </Suspense>
            </div>

            {userRole === 'actor' && location.pathname !== '/me/consent' && location.pathname !== '/me/checkin' && <BottomNav />}
          </div>
        </div>
      )}
    </>
  );
  return (
    <Suspense fallback={<SystemBootLoader />}>
      {needsExtendedStyles ? <ExtendedRouteFrame>{shell}</ExtendedRouteFrame> : shell}
    </Suspense>
  );
}

function App() {
  const cleanupFailed = useAuthStore(state => state.cleanupFailed);
  const lang = useSettingsStore(state => state.lang);
  return (
    <BrowserRouter>
      <AppUpdatePrompt />
      {cleanupFailed && <p className="protocol-cleanup-status" role="alert">{lang === 'ko'
        ? '이 기기의 계정 데이터 정리를 완료하지 못했습니다.'
        : 'Account data could not be fully removed from this device.'}</p>}
      <AppShell />
    </BrowserRouter>
  );
}

export default App;
