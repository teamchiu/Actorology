import { useEffect, useState } from 'react';
import TodayDashboard from '../../components/dashboard/TodayDashboard';
import { getTodayStr } from '../../utils/storage';
import { firebaseService } from '../../services/firebaseService';
import { useAuthStore } from '../../stores/useAuthStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { useOfflineQueueStore } from '../../stores/useOfflineQueueStore';
import { useCheckinDraftStore } from '../../stores/useCheckinDraftStore';
import type { DayMetrics } from '../../utils/scienceEngine';
import { getMorningServerDate } from '../../services/morningCheck';
import { useMorningDraftStore } from '../../stores/useMorningDraftStore';
import { saveActorBootstrap } from '../../utils/encryptedActorBootstrap';

export default function RitualFlow() {
  const user = useAuthStore((state) => state.user);
  const profileProductionId = useAuthStore((state) => state.profile?.activeProductionId);
  const productionIds = useAuthStore((state) => state.profile?.productionIds);
  const contextSource = useAuthStore((state) => state.contextSource);
  const activeProductionId = useSettingsStore((state) => state.activeProductionId);
  const assigned = productionIds ?? [];
  const productionId = [profileProductionId, activeProductionId]
    .find((id): id is string => Boolean(id) && assigned.includes(id as string))
    ?? assigned[0] ?? profileProductionId ?? activeProductionId;
  const scope = JSON.stringify([user?.uid, productionId, getTodayStr()]);
  const pendingCount = useOfflineQueueStore((state) => state.pendingCount);
  const draft = useCheckinDraftStore((state) => state.draft);
  const morningDraft = useMorningDraftStore(state => state.draft);
  const syncingScope = useOfflineQueueStore(state => state.syncingScope);
  const retryScope = useOfflineQueueStore(state => state.retryScope);
  const dateReviewScope = useOfflineQueueStore(state => state.dateReviewScope);
  const morningScope = JSON.stringify([user?.uid, productionId]);
  const [refresh, setRefresh] = useState(0);
  const [view, setView] = useState<{ scope: string; today: Pick<DayMetrics, 'date'> | null; history: Array<Pick<DayMetrics, 'date'>>; pending: boolean; failed: boolean; loading: boolean }>({
    scope: '', today: null, history: [], pending: false, failed: false, loading: true,
  });
  useEffect(() => { if (user && productionId) void useMorningDraftStore.getState().hydrate(user.uid, productionId); }, [user, productionId]);

  useEffect(() => {
    let cancelled = false;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    async function initData() {
      if (!user) return;
      const date = getTodayStr();
      const baseline = { scope, today: null, history: [], pending: false, failed: false, loading: true };
      try {
        baseline.pending = await useOfflineQueueStore.getState().hasPendingCheckin(user.uid, productionId, date) ||
          await useOfflineQueueStore.getState().hasPendingMorningCheckin(user.uid, productionId);
      } catch {
        baseline.failed = true;
      }
      if (cancelled) return;
      if (!navigator.onLine || contextSource === 'OFFLINE_VERIFIED_CONTEXT') {
        setView({ ...baseline, failed: true, loading: false });
        return;
      }
      setView(baseline);
      // A slow read is unknown, not evidence of an absent submission. This is
      // only a presentation deadline; network/transaction timeouts are unchanged.
      timeout = setTimeout(() => {
        if (!cancelled) setView({ ...baseline, failed: true, loading: false });
      }, 5000);
      const [record, history] = await Promise.allSettled([
        getMorningServerDate().then(async serverDate => {
          if (serverDate === null) throw new Error('MORNING_SERVER_DATE_UNAVAILABLE');
          const state = useAuthStore.getState();
          const context = state.offlineContext;
          if (state.user?.uid === user.uid && !state.isLocked && context?.actorUid === user.uid && context.productionId === productionId) {
            const updated = { ...context, serverSubmissionDay: serverDate };
            await saveActorBootstrap(updated).catch(() => undefined);
            if (useAuthStore.getState().offlineContext === context) useAuthStore.setState({ offlineContext: updated });
          }
          return firebaseService.getTodayCheckin(user.uid, serverDate, productionId);
        }),
        firebaseService.getRecentSubmissionDates(user.uid, productionId),
      ]);
      if (cancelled) return;
      clearTimeout(timeout);
      const today = record.status === 'fulfilled'
        ? record.value?.productionId === productionId ? record.value.metrics : null
        : baseline.today;
      setView({ ...baseline, today, loading: false,
        failed: baseline.failed || record.status === 'rejected' || history.status === 'rejected',
        history: history.status === 'fulfilled' ? history.value : [],
      });
    }
    void initData();
    const refreshStatus = () => setRefresh((value) => value + 1);
    window.addEventListener('online', refreshStatus);
    window.addEventListener('focus', refreshStatus);
    return () => {
      cancelled = true;
      clearTimeout(timeout);
      window.removeEventListener('online', refreshStatus);
      window.removeEventListener('focus', refreshStatus);
    };
  }, [user, productionId, scope, pendingCount, refresh, contextSource]);

  const current = view.scope === scope;
  return <TodayDashboard today={current ? view.today : null} history={current ? view.history : []}
    loading={!current || view.loading} pending={current && view.pending} failed={current && view.failed}
    canStartWithoutStatus={contextSource === 'OFFLINE_VERIFIED_CONTEXT'}
    syncing={syncingScope === morningScope} retryRequired={retryScope === morningScope}
    dateReviewRequired={dateReviewScope === morningScope}
    hasDraft={(draft?.actorId === user?.uid && draft?.productionId === productionId) ||
      (morningDraft?.actorId === user?.uid && morningDraft?.productionId === productionId)}
    onRefresh={() => setRefresh((value) => value + 1)} />;
}
