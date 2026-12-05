import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

function read(path: string) {
  return readFileSync(resolve(process.cwd(), path), 'utf8');
}

describe('production launch blocker regressions', () => {
  it('persists queued check-ins encrypted in IndexedDB and distinguishes queued UI', () => {
    const storage = read('src/utils/encryptedQueueStorage.ts');
    const queue = read('src/stores/useOfflineQueueStore.ts');
    const checkin = read('src/features/checkin/CheckinWizard.tsx');
    const submissionState = read('src/components/actor/ActorSubmissionState.tsx');

    expect(storage).toContain("name: 'AES-GCM'");
    expect(storage).toContain("indexedDB.open(DB_NAME");
    expect(queue).toContain('persistEncryptedQueueItem');
    expect(queue).toContain('hasPendingCheckin');
    expect(checkin).toContain('ActorSubmissionState');
    expect(submissionState).toContain('pending ?');
    expect(submissionState).toContain('Saved securely on this device');
    expect(submissionState).toContain('Today’s check is complete');
    expect(read('src/features/checkin/useCheckin.ts')).not.toContain('saveTodayMetricsCache');
  });

  it('requires an exact production boundary for actor trend access', () => {
    const functions = read('functions/src/index.ts');
    expect(functions).toContain('canAccessActorInProduction');
    expect(functions).toContain('!productionId || !(await canAccessActorInProduction');
    expect(functions).toContain(".where('productionId', '==', productionId)");
  });

  it('limits non-admin TEAM CHIU to assigned productions while preserving representative access', () => {
    const functions = read('functions/src/index.ts');
    const rules = read('firestore.rules');

    expect(functions).toContain("profile.status === 'approved'");
    expect(functions).toContain("profile.role !== 'admin' && !profile.productionIds.includes(productionId)");
    expect(functions).toContain("if (profile?.role === 'admin') return true");
    expect(functions).toContain("requesterProfile.role === 'admin'");
    expect(functions).toContain("const hasProductionAccess = requesterProfile.role === 'admin'");
    expect(rules).toContain('allow read: if isAdmin() || hasProductionAccess(productionId);');
    expect(rules).not.toContain('allow read: if isSignedIn();');
  });

  it('retires PIN invitations and prevents multi-production self registration', () => {
    const rules = read('firestore.rules');
    expect(rules).toContain('request.resource.data.productionIds.size() <= 1');
    expect(rules).toContain('// Legacy invitation onboarding was retired.');
    expect(rules).toContain('allow read, write: if false;');
  });

  it('ships the composite indexes used by production queries', () => {
    const indexes = JSON.parse(read('firestore.indexes.json')) as {
      indexes: Array<{ collectionGroup: string; fields: Array<Record<string, string>> }>;
    };
    expect(indexes.indexes).toEqual(expect.arrayContaining([
      expect.objectContaining({
        collectionGroup: 'checkins',
        fields: expect.arrayContaining([
          expect.objectContaining({ fieldPath: 'userId' }),
          expect.objectContaining({ fieldPath: 'productionId' }),
          expect.objectContaining({ fieldPath: 'date', mode: 'DESCENDING' }),
        ]),
      }),
      expect.objectContaining({
        collectionGroup: 'users',
        fields: expect.arrayContaining([
          expect.objectContaining({ fieldPath: 'productionIds', arrayConfig: 'CONTAINS' }),
        ]),
      }),
    ]));
  });

  it('does not retain sensitive health fields without collection consent', () => {
    const functions = read('functions/src/index.ts');
    expect(functions).toContain('const healthDataConsent = consentInput.healthDataConsent === true');
    expect(functions).toContain('baseline: healthDataConsent ?');
    expect(functions).toContain('injuryHistory: healthDataConsent ?');
    expect(functions).toContain('shareDetailsWithAdmin: healthDataConsent &&');
  });

  it('stores only direct daily answers instead of synthetic unmeasured answers', () => {
    const functions = read('functions/src/index.ts');
    expect(functions).toContain('interface DirectDailyAnswers');
    expect(functions).toContain('Unasked sleep, pain, illness, hydration, and nutrition fields');
    expect(functions).not.toContain('sleepDuration: 3');
    expect(functions).not.toContain('hydrationStatus: 3');
    expect(functions).toContain('confidence: 60');
  });

  it('versions legacy submissions and hides automatic composite status from the actor dashboard', () => {
    const functions = read('functions/src/index.ts');
    const dashboard = read('src/components/dashboard/TodayDashboard.tsx');

    expect(functions).toContain("questionnaire_version: 'questionnaire_v1'");
    expect(functions).toContain("runtime_mode: 'runtime_legacy'");
    expect(functions).toContain("actor_visibility_policy: 'raw_answers_only_v1_2'");
    expect(functions).toContain('...LEGACY_DAILY_CHECK_CONTRACT');
    expect(read('src/components/dashboard/TodayFrame.tsx')).toContain('data-legacy-metrics-hidden');
    expect(dashboard).toContain('복합 점수, 위험 등급, 촬영 적합성 판단은 표시하지 않습니다.');
    expect(dashboard).not.toContain('<ReadinessHero');
    expect(dashboard).not.toContain('today.readiness <');
  });

  it('omits absent optional answers before Firestore writes and offers an explicit retry', () => {
    const functions = read('functions/src/index.ts');
    const checkin = read('src/features/checkin/CheckinWizard.tsx');
    const hook = read('src/features/checkin/useCheckin.ts');

    expect(functions).toContain('...(demandingScene ? { demandingScene } : {})');
    expect(functions).not.toContain("demandingScene: typeof raw.demandingScene");
    expect(hook).toContain('setError(deps.gateway.explainError(failure, lang))');
    expect(checkin).toContain('onAdvance={step === 3 ? submit : advance}');
  });

  it('flushes the selected revision before submitting and prevents stale alternate dev ports', () => {
    const hook = read('src/features/checkin/useCheckin.ts');
    const viteConfig = read('vite.config.ts');

    expect(hook).toContain('const payload = serializeMorning(submitted)');
    const flush = hook.indexOf('await persistence.flushNow(submitted)');
    expect(flush).toBeGreaterThanOrEqual(0);
    expect(flush).toBeLessThan(hook.indexOf('await deps.gateway.submit(payload, currentDate)'));
    expect(viteConfig).toContain('strictPort: true');
    expect(viteConfig).not.toContain('clientPort: 5173');
  });

  it('ships production liveness and exact-release verification', () => {
    const functions = read('functions/src/index.ts');
    const productionSmoke = read('scripts/production-smoke.mjs');
    const packageJson = read('package.json');

    expect(functions).toContain("app.get('/healthz'");
    expect(functions).toContain("service: 'actorology-api'");
    expect(productionSmoke).toContain('Production JavaScript matches the local release build');
    expect(productionSmoke).toContain('Daily Check API exists and rejects unauthenticated writes');
    expect(packageJson).toContain('"qa:production": "node scripts/production-smoke.mjs"');
  });

  it('treats repeated daily-check submissions as an idempotent success', () => {
    const functions = read('functions/src/index.ts');
    const apiClient = read('src/api/apiClient.ts');
    const gateway = read('src/features/checkin/checkinGateway.ts');

    expect(functions).toContain('transactionResult.existing = existing.data()');
    expect(functions).toContain('existing: true');
    expect(functions).toContain('requesterProfile.productionIds.includes(requestedProductionId)');
    expect(functions).toContain('const existingBeforeRateLimit = await checkinRef.get()');
    expect(functions.indexOf('const existingBeforeRateLimit = await checkinRef.get()'))
      .toBeLessThan(functions.indexOf("await assertRateLimit('daily_check_actor'"));
    expect(apiClient).toContain('getApiErrorDetails');
    expect(gateway).toContain('getApiErrorDetails(failure)');
  });

  it('keeps staff roster reads inside the signed-in staff production boundary', () => {
    const members = read('src/routes/admin/members.tsx');
    const service = read('src/services/firebaseService.ts');
    const functions = read('functions/src/index.ts');

    expect(members).toContain('firebaseService.getStaffRoster()');
    expect(service).toContain("apiClient('/staff/roster')");
    expect(functions).toContain("app.get('/staff/roster'");
    expect(functions).toContain("requesterProfile?.productionIds");
    expect(functions).toContain(".where('productionIds', 'array-contains', productionId)");
    expect(functions).not.toContain('/staff/invitations');
    expect(service).not.toContain('/staff/invitations');
    expect(members).not.toContain('generated-invitation-pin');
    expect(members).not.toContain('PIN 발급');
  });

  it('shows all active productions to admins and assigned productions to other TEAM CHIU roles', () => {
    const dashboard = read('src/routes/staff/dashboard.tsx');
    const hooks = read('src/features/records/useScopedRecords.ts');
    const gateway = read('src/features/records/recordsGateway.ts');
    const staff = read('functions/src/routes/staff.ts');
    const catalog = staff.slice(staff.indexOf("staffRouter.get('/staff/productions'"));

    expect(dashboard).toContain('useStaffProductions()');
    expect(dashboard).toContain('htmlFor="production-select"');
    expect(dashboard).not.toContain('selectedSceneId');
    expect(hooks).toContain('readStaffProductions(signal)');
    expect(gateway).toContain("deps.read('/staff/productions', { signal })");
    expect(catalog).toContain("staffRouter.get('/staff/productions'");
    expect(catalog).toContain("requesterProfile.role === 'admin'");
    expect(catalog).toContain('new Set(requesterProfile.productionIds)');
    expect(catalog).toContain(".filter((production) => production.status !== 'archived')");
  });

  it('shares the operational discomfort area while keeping detailed pain data consent-restricted', () => {
    const functions = read('functions/src/index.ts');

    expect(functions).toContain('// Body area is an operational field shared with approved TEAM CHIU.');
    expect(functions).toContain("focus_area: typeof data.answers.focusArea === 'string'");
    expect(functions).toContain("pain_type: shareDetailedPain ? (data.answers.painType || 'none') : 'none'");
    expect(functions).toContain('pain: shareDetailedPain ? Math.round(data.metrics.burden?.pain ?? 0) : 0');
    expect(functions).not.toContain("focus_area: shareDetailedPain ? (data.answers.focusArea || 'General') : '비공개 (미공유)'");
  });

  it('uses one shared operational monitor for admin and staff roles', () => {
    const app = read('src/App.tsx');
    const topNav = read('src/components/ui/AdminTopNav.tsx');

    expect(app).toContain("if (role === 'admin') return '/staff'");
    expect(app).toContain('path="/admin"');
    expect(app).toContain('<Navigate to="/staff" replace />');
    expect(app).not.toContain("import('./routes/admin/dashboard')");
    expect(topNav.match(/to: '\/staff', label: '모니터'/g)).toHaveLength(2);
  });
});
