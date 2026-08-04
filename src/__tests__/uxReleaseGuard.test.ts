import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

describe('UX P0/P1 release guardrails', () => {
  it('offers TEAM CHIU as a reviewed role request, never as immediate authority', () => {
    const authScreen = read('src/components/auth/AuthScreen.tsx');
    const authStore = read('src/stores/useAuthStore.ts');
    const functions = read('functions/src/index.ts');
    expect(authScreen).toContain("useState<'actor' | 'staff'>('actor')");
    expect(authScreen).toContain("setRequestedRole('staff')");
    expect(authScreen).toContain('모든 계정은 담당자 확인 후 활성화됩니다.');
    expect(authStore).toContain("role: 'actor'");
    expect(authStore).toContain('requestedRole,');
    expect(functions).toContain("const requestedRole = target.requestedRole === 'staff' ? 'staff' : 'actor'");
    expect(functions).toContain("role: isAdmin ? requestedRole : 'actor'");
  });

  it('activates the session lifecycle and requires login after locking', () => {
    const app = read('src/App.tsx');
    expect(app).toContain('useAppLifecycle();');
    expect(app).toContain('if (user && isLocked) return <SessionLockScreen />');
    expect(app).toContain('다시 로그인');
  });

  it('never enables health sharing by default or reintroduces the removed family option', () => {
    const health = read('src/routes/me/healthProfile.tsx');
    expect(health).toContain('shareWorkSummaryWithStaff: false');
    expect(health).not.toContain('젊은 나이 원인 불명 돌연사/심장질환 있음');
  });

  it('activates new releases immediately but reloads only the read-only monitor', () => {
    const vite = read('vite.config.ts');
    const main = read('src/main.tsx');
    const updatePrompt = read('src/components/ui/AppUpdatePrompt.tsx');
    const forceRefresh = read('public/sw-force-refresh.js');
    expect(vite).toContain("registerType: 'prompt'");
    expect(vite).toContain('skipWaiting: true');
    expect(vite).toContain('clientsClaim: true');
    expect(vite).toContain("importScripts: ['/sw-force-refresh.js']");
    expect(main).not.toContain("navigator.serviceWorker.addEventListener('controllerchange'");
    expect(forceRefresh).toContain("!url.pathname.startsWith('/staff')");
    expect(forceRefresh).toContain('client.navigate(client.url)');
    expect(forceRefresh).not.toContain('/me/checkin');
    expect(updatePrompt).toContain("const protectedDraftRoutes = ['/me/checkin', '/me/consent', '/me/health']");
    expect(updatePrompt).toContain('disabled={protectsUnsavedDraft || updating}');
    expect(updatePrompt).toContain('await updateServiceWorker(true)');
    expect(updatePrompt).toContain("const isReadOnlyMonitor = location.pathname.startsWith('/staff')");
    expect(updatePrompt).toContain('if (!needRefresh || !isReadOnlyMonitor || protectsUnsavedDraft || automaticUpdateStarted.current) return');
  });

  it('keeps the established character-led authentication hero', () => {
    const authScreen = read('src/components/auth/AuthScreen.tsx');
    const productDesign = read('src/product-design.css');
    expect(authScreen).toContain('/trainer-character.webp');
    expect(authScreen).toContain('auth-character-stage');
    expect(authScreen).toContain('auth-character-status');
    expect(authScreen).toContain('auth-character-reflection');
    expect(authScreen).toContain('className="auth-record-notice"');
    expect(authScreen).toContain('className="auth-copy-second-line"');
    expect(authScreen).not.toContain('auth-object-stage');
    expect(productDesign).not.toContain('.auth-object');
    expect(productDesign).toContain('.auth-record-notice');
    expect(productDesign).toContain('white-space: nowrap');
    expect(productDesign).toContain('grid-template-columns: minmax(300px, 0.92fr) minmax(320px, 1.08fr)');
    expect(productDesign.match(/aspect-ratio: 9 \/ 16/g)).toHaveLength(2);
    expect(productDesign).toContain('object-fit: contain');
  });

  it('keeps the actor detail focused on today, recent change, and collapsed health history', () => {
    const detail = read('src/routes/staff/actorDetail.tsx');

    expect(detail).toContain('eyebrow="오늘 핵심"');
    expect(detail).toContain('eyebrow="최근 변화"');
    expect(detail).toContain('eyebrow="공유 건강 히스토리"');
    expect(detail).toContain('const [trendPeriod, setTrendPeriod] = useState<7 | 28>(7)');
    expect(detail).toContain('const [trendExpanded, setTrendExpanded] = useState(false)');
    expect(detail).toContain('const [healthExpanded, setHealthExpanded] = useState(false)');
    expect(detail).toContain('resetItems.slice(0, 2)');
    expect(detail).toContain('reasons.slice(0, 2)');
    expect(detail).toContain('staff-actor-profile-tile');
    expect(detail).toContain('staff-actor-status-tile');
    expect(detail).toContain('staff-actor-metric-tiles');
    expect(detail).toContain('staff-detail-bento');
    expect(detail).toContain('dataKey="recovery"');
    expect(detail).toContain('dataKey="burden"');
    expect(detail).not.toContain('내부 신뢰도');
    expect(detail).not.toContain('dataKey="mental"');
    expect(detail).not.toContain('dataKey="body"');
    expect(detail).not.toContain('dataKey="scene"');
  });

  it('keeps actor navigation available during the daily check', () => {
    const bottomNav = read('src/components/ui/BottomNav.tsx');
    expect(bottomNav).toContain("{ path: '/me/checkin'");
    expect(bottomNav).not.toContain("location.pathname === '/me/checkin') return null");
  });

  it('returns staff users to the public entry route after logout', () => {
    const staffDashboard = read('src/routes/staff/dashboard.tsx');
    expect(staffDashboard).toContain('const handleLogout = async () =>');
    expect(staffDashboard).toContain("navigate('/', { replace: true })");
    expect(staffDashboard).toContain('onClick={handleLogout}');
  });

  it('keeps the admin health record editor inside a main landmark', () => {
    const healthProfile = read('src/routes/staff/healthProfile.tsx');
    expect(healthProfile.match(/<main/g)).toHaveLength(2);
    expect(healthProfile).not.toContain("return (\n      <div style={{ minHeight: '100vh'");
  });

  it('keeps one product accent and separates consent actions from actor navigation', () => {
    const settings = read('src/routes/me/settings.tsx');
    const consent = read('src/routes/me/consent.tsx');
    const productDesign = read('src/product-design.css');
    expect(settings).not.toContain('var(--c-purple)');
    expect(consent).toContain('consent-action-dock');
    expect(productDesign).toContain('--c-purple: var(--product-accent)');
    expect(productDesign).toContain('bottom: calc(var(--nav-height) + max(20px, var(--safe-bottom)))');
  });

  it('keeps narrow Korean authentication copy and keyboard focus accessible', () => {
    const productDesign = read('src/product-design.css');
    const settings = read('src/routes/me/settings.tsx');
    expect(productDesign).toContain('@media (max-width: 360px)');
    expect(productDesign).toContain('white-space: normal');
    expect(productDesign).toContain(':focus-visible');
    expect(settings).toContain('aria-pressed={selected}');
    expect(settings).toContain('aria-busy={saving}');
  });

  it('never reports rejected daily checks as queued successes', () => {
    const checkin = read('src/routes/me/checkin.tsx');
    const offlineQueue = read('src/stores/useOfflineQueueStore.ts');
    const functions = read('functions/src/index.ts');
    expect(checkin).toContain('const apiError = getApiErrorDetails(error)');
    expect(checkin).toContain('const canRetryLater = !apiError || apiError.status >= 500');
    expect(checkin).toContain('apiError.status === 409');
    expect(offlineQueue).toContain('const apiError = getApiErrorDetails(error)');
    expect(offlineQueue).toContain('apiError.status >= 500');
    expect(functions).toContain('existing: true');
  });

  it('never fabricates operational report history', () => {
    const reportChart = read('src/components/report/ReadinessTrendChart.tsx');
    expect(reportChart).not.toContain('pseudoRandom');
    expect(reportChart).not.toContain('randomWalk');
    expect(reportChart).toContain('합성 데이터는 사용하지 않습니다.');
    expect(reportChart).toContain("checkins.filter((item) => item.date !== 'MISSING')");
  });

  it('maps server operational status and trend deltas into the client model', () => {
    const service = read('src/services/firebaseService.ts');
    const summary = read('src/components/report/ProjectCommandSummary.tsx');
    expect(service).toContain("raw.status === 'Focus'");
    expect(service).toContain('recovery_delta');
    expect(summary).not.toContain("Today's Readiness");
    expect(summary).not.toContain('from yesterday');
  });

  it('never fabricates a recovery recommendation when a production has no check data', () => {
    const dashboard = read('src/routes/staff/dashboard.tsx');
    expect(dashboard).toContain('if (analytics.valid === 0) return []');
    expect(dashboard).toContain('체크 데이터가 쌓이면 회복 추천이 표시됩니다.');
    expect(dashboard).toContain('현재 추가 회복 조치가 필요하지 않습니다.');
    expect(dashboard).not.toContain("suggestions.push('가벼운 순환')");
  });

  it('honors reduced motion and gives check-in transitions a single owner', () => {
    const main = read('src/main.tsx');
    const checkin = read('src/routes/me/checkin.tsx');
    const indexCss = read('src/index.css');
    const designCss = read('src/design-engineering.css');

    expect(main).toContain('<MotionConfig reducedMotion="user">');
    expect(checkin).toContain('useReducedMotion()');
    expect(checkin).toContain("translateX(12px)");
    expect(indexCss).not.toContain('animation: fade-slide-up');
    expect(indexCss).not.toContain('@keyframes pulse-glow');
    expect(indexCss).not.toContain('animation: breathe');
    expect(designCss).toContain('transition-property: color, background-color, border-color, opacity, box-shadow');
  });

  it('requires an accessible confirmation dialog for destructive member actions', () => {
    const members = read('src/routes/admin/members.tsx');
    const designCss = read('src/design-engineering.css');

    expect(members).not.toContain('window.confirm');
    expect(members).toContain('role="alertdialog"');
    expect(members).toContain('aria-modal="true"');
    expect(members).toContain('cancelRef.current?.focus()');
    expect(members).toContain("event.key === 'Escape'");
    expect(designCss).toContain('.member-action-button');
    expect(designCss).toContain('min-height: 44px');
  });
});
