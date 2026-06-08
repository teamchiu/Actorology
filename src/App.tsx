import { useEffect, type ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './stores/useAuthStore';
import { useSettingsStore } from './stores/useSettingsStore';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';

// Routes
import RitualFlow from './routes/me/flow';
import CheckinPage from './routes/me/checkin';
import TrendsPage from './routes/me/trends';
import SettingsPage from './routes/me/settings';
import MyHealthProfilePage from './routes/me/healthProfile';
import StaffDashboard from './routes/staff/dashboard';
import StaffActorDetailPage from './routes/staff/actorDetail';
import StaffActorHealthProfile from './routes/staff/healthProfile';
import StaffReportPage from './routes/staff/report';
import AdminDashboard from './routes/admin/dashboard';
import AdminMembersPage from './routes/admin/members';
import { AuthScreen } from './components/auth/AuthScreen';
import { AwaitingApproval } from './components/auth/AwaitingApproval';
import BottomNav from './components/ui/BottomNav';
import AdminTopNav from './components/ui/AdminTopNav';
import { useOfflineSync } from './hooks/useOfflineSync';

import { Lock } from 'lucide-react';

const queryClient = new QueryClient();

function SystemBootLoader() {
  return (
    <div style={{
      minHeight: '100vh', width: '100vw',
      background: '#0B0C10',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '24px', overflow: 'hidden', position: 'relative',
      fontFamily: "'Courier New', Courier, monospace",
      color: '#F3EFE9',
    }}>
      {/* Blueprint grid overlay */}
      <div style={{
        position: 'absolute', inset: 0,
        backgroundImage: `
          linear-gradient(rgba(207, 74, 44, 0.03) 1px, transparent 1px),
          linear-gradient(90deg, rgba(207, 74, 44, 0.03) 1px, transparent 1px)
        `,
        backgroundSize: '30px 30px',
        pointerEvents: 'none',
      }} />

      {/* Noise texture overlay */}
      <div className="noise-overlay" style={{ opacity: 0.08 }} />

      <div style={{ textAlign: 'center', maxWidth: 320, zIndex: 2 }}>
        {/* Spinning dashed loader */}
        <div style={{ position: 'relative', marginBottom: 32, display: 'inline-block' }}>
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }}
            style={{
              width: 72,
              height: 72,
              borderRadius: '50%',
              border: '3px dashed #CF4A2C',
              borderTopColor: 'transparent',
            }}
          />
          <div style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#CF4A2C'
          }}>
            <Lock size={24} />
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            background: '#2B2927',
            color: '#F3EFE9',
            padding: '4px 12px',
            fontSize: 10,
            fontWeight: 900,
            letterSpacing: '0.2em',
            borderRadius: 2,
            display: 'inline-block',
            marginBottom: 16,
            textTransform: 'uppercase',
            border: '1px solid rgba(255,255,255,0.15)',
          }}
        >
          INITIALIZING CONNECTION...
        </motion.div>

        <h3 style={{ fontSize: 18, fontWeight: 900, margin: '0 0 12px', letterSpacing: '0.05em' }}>
          시스템 연결 중...
        </h3>
        
        <p style={{ fontSize: 11, color: 'rgba(243,239,233,0.5)', lineHeight: 1.6, margin: '0 0 32px' }}>
          보안 토큰 유효성 및 액터로지 시스템 무결성을 확인하고 있습니다.
        </p>

        {/* Status log simulation */}
        <div style={{
          padding: '12px 16px',
          background: 'rgba(255,255,255,0.02)',
          border: '1.5px solid #2B2927',
          borderRadius: 2,
          textAlign: 'left',
          fontSize: 9.5,
          color: 'rgba(243,239,233,0.6)',
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}>
          <div style={{ color: '#00D97F' }}>[OK] STORAGE_KEY_DECRYPTED</div>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <motion.div
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 1, repeat: Infinity }}
              style={{ width: 4, height: 4, borderRadius: '50%', background: '#CF4A2C' }}
            />
            <span>ESTABLISHING_SECURE_AUTH_LINK...</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function routeForRole(role?: string) {
  if (role === 'admin') return '/admin';
  if (role === 'staff' || role === 'trainer') return '/staff';
  return '/me/today';
}

function AuthGuard({ children, roles }: { children: ReactNode; roles: string[] }) {
  const { user, profile, loading } = useAuthStore();

  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;

  const userRole = profile?.role || 'actor';
  if (roles && !roles.includes(userRole)) {
    return <Navigate to={routeForRole(userRole)} replace />;
  }

  return <>{children}</>;
}

function AppShell() {
  const { user, profile, loading } = useAuthStore();
  const { theme, activeProductionId, setActiveProductionId } = useSettingsStore();
  
  // Initialize Zero-Trust Offline Synchronization
  useOfflineSync();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    if (profile?.role === 'admin') return;
    if (!profile?.activeProductionId) return;
    if (!profile.productionIds?.includes(activeProductionId) && activeProductionId !== profile.activeProductionId) {
      setActiveProductionId(profile.activeProductionId);
    }
  }, [profile?.role, profile?.activeProductionId, profile?.productionIds, activeProductionId, setActiveProductionId]);

  if (loading) return <SystemBootLoader />;

  const hasProductionAccess = profile?.role === 'admin' || (!!profile?.activeProductionId && !!profile?.productionIds?.includes(profile.activeProductionId));
  const defaultRoute = routeForRole(profile?.role);

  return (
    <AnimatePresence mode="wait">
      {!user ? (
        <AuthScreen />
      ) : profile?.status === 'pending' ? (
        <div style={{ minHeight: '100vh', width: '100vw', background: '#050505', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <AwaitingApproval />
        </div>
      ) : profile?.status === 'approved' && !hasProductionAccess ? (
        <div style={{ minHeight: '100vh', width: '100vw', background: '#050505', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, textAlign: 'center' }}>
          <div style={{ maxWidth: 360 }}>
            <h2 style={{ fontSize: 24, fontWeight: 900, marginBottom: 12 }}>작품 접근 권한이 필요합니다</h2>
            <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.45)', lineHeight: 1.6 }}>
              이 계정은 아직 참여 작품에 배정되지 않았습니다. 관리자에게 작품 멤버 등록을 요청해 주세요.
            </p>
          </div>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="app-container"
        >
          <div style={{ position: 'fixed', inset: 0, background: '#000', zIndex: -1 }} />

          <div style={{ maxWidth: 430, margin: '0 auto', minHeight: '100vh', display: 'flex', flexDirection: 'column', position: 'relative' }}>
            {/* Admin/Staff Navigation */}
            {(profile?.role === 'admin' || profile?.role === 'staff' || profile?.role === 'trainer') && <AdminTopNav />}

            <main style={{ flex: 1, paddingTop: (profile?.role === 'admin' || profile?.role === 'staff' || profile?.role === 'trainer') ? 60 : 0 }}>
              <Routes>
                {/* Actor Routes — also accessible by admin */}
                <Route path="/me/today" element={<AuthGuard roles={['actor']}><RitualFlow /></AuthGuard>} />
                <Route path="/me/checkin" element={<AuthGuard roles={['actor']}><CheckinPage /></AuthGuard>} />
                <Route path="/me/trends" element={<AuthGuard roles={['actor']}><TrendsPage /></AuthGuard>} />
                <Route path="/me/health" element={<AuthGuard roles={['actor']}><MyHealthProfilePage /></AuthGuard>} />
                <Route path="/me/settings" element={<AuthGuard roles={['actor', 'staff', 'trainer', 'admin']}><SettingsPage /></AuthGuard>} />

                {/* Staff/Admin Routes */}
                <Route path="/staff" element={<AuthGuard roles={['staff', 'trainer', 'admin']}><StaffDashboard /></AuthGuard>} />
                <Route path="/staff/report" element={<AuthGuard roles={['staff', 'trainer', 'admin']}><StaffReportPage /></AuthGuard>} />
                <Route path="/staff/actor/:actorId" element={<AuthGuard roles={['staff', 'trainer', 'admin']}><StaffActorDetailPage /></AuthGuard>} />
                <Route path="/staff/actor/:actorId/health" element={<AuthGuard roles={['staff', 'trainer', 'admin']}><StaffActorHealthProfile /></AuthGuard>} />
                <Route path="/admin" element={<AuthGuard roles={['admin']}><AdminDashboard /></AuthGuard>} />
                <Route path="/admin/members" element={<AuthGuard roles={['admin']}><AdminMembersPage /></AuthGuard>} />
                <Route path="/admin/settings" element={<AuthGuard roles={['admin']}><SettingsPage /></AuthGuard>} />

                {/* Redirects */}
                <Route path="/login" element={<Navigate to="/" replace />} />
                <Route path="/me" element={<Navigate to="/me/today" replace />} />
                <Route path="/" element={<Navigate to={defaultRoute} replace />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>

            {(profile?.role || 'actor') === 'actor' && <BottomNav />}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
