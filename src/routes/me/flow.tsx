import { useEffect, useState } from 'react';
import TodayDashboard from '../../components/dashboard/TodayDashboard';
import { useAuthStore } from '../../stores/useAuthStore';
import { useOfflineQueueStore } from '../../stores/useOfflineQueueStore';
import { useCheckinDraftStore } from '../../stores/useCheckinDraftStore';
import { useMorningDraftStore } from '../../stores/useMorningDraftStore';
import { saveActorBootstrap } from '../../utils/encryptedActorBootstrap';
import { useCheckinScope } from '../../features/checkin/useCheckin';
import { kstDate } from '../../features/records/recordRules';
import { useTodayStatus } from '../../features/records/useScopedRecords';

export default function RitualFlow() {
  const { uid, productionId } = useCheckinScope();
  const contextSource = useAuthStore(state => state.contextSource);
  const [online, setOnline] = useState(() => navigator.onLine);
  const offline = !online || contextSource === 'OFFLINE_VERIFIED_CONTEXT';
  const result = useTodayStatus(productionId, !offline);
  const operationalDate = result.state === 'success' ? result.data.operationalDate : undefined;
  const pendingDate = operationalDate ?? kstDate();
  const pendingCount = useOfflineQueueStore(state => state.pendingCount);
  const syncingScope = useOfflineQueueStore(state => state.syncingScope);
  const retryScope = useOfflineQueueStore(state => state.retryScope);
  const dateReviewScope = useOfflineQueueStore(state => state.dateReviewScope);
  const hasLegacyDraft = useCheckinDraftStore(state => state.draft?.actorId === uid && state.draft?.productionId === productionId);
  const hasMorningDraft = useMorningDraftStore(state => state.draft?.actorId === uid && state.draft?.productionId === productionId);
  const scope = JSON.stringify([uid, productionId]);
  const [pending, setPending] = useState<{ scope: string; exists: boolean; failed: boolean }>();

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  useEffect(() => {
    if (uid && productionId) void useMorningDraftStore.getState().hydrate(uid, productionId);
  }, [uid, productionId]);

  useEffect(() => {
    if (!uid || !productionId) return;
    let active = true;
    const queue = useOfflineQueueStore.getState();
    void (async () => {
      try {
        const exists = await queue.hasPendingCheckin(uid, productionId, pendingDate) ||
          await queue.hasPendingMorningCheckin(uid, productionId);
        if (active) setPending({ scope, exists, failed: false });
      } catch {
        if (active) setPending({ scope, exists: false, failed: true });
      }
    })();
    return () => { active = false; };
  }, [uid, productionId, pendingDate, scope, pendingCount]);

  useEffect(() => {
    const auth = useAuthStore.getState();
    const context = auth.offlineContext;
    if (!operationalDate || auth.isLocked || !context || context.actorUid !== uid ||
      context.productionId !== productionId || context.serverSubmissionDay === operationalDate) return;
    const updated = { ...context, serverSubmissionDay: operationalDate };
    void saveActorBootstrap(updated).catch(() => undefined);
    if (useAuthStore.getState().offlineContext === context) useAuthStore.setState({ offlineContext: updated });
  }, [uid, productionId, operationalDate]);

  const queueStatus = pending?.scope === scope ? pending : undefined;
  const submitted = result.state === 'success' && result.data.state === 'submitted';
  return <TodayDashboard today={submitted ? { date: result.data.operationalDate } : null}
    loading={result.state === 'loading' || Boolean(uid && productionId && !queueStatus)}
    pending={queueStatus?.exists} failed={offline || result.state === 'error' || result.state === 'idle' || queueStatus?.failed}
    canStartWithoutStatus={contextSource === 'OFFLINE_VERIFIED_CONTEXT'}
    syncing={syncingScope === scope} retryRequired={retryScope === scope}
    dateReviewRequired={dateReviewScope === scope} hasDraft={hasLegacyDraft || hasMorningDraft}
    onRefresh={result.retry} />;
}
