import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useAuthStore } from '../../stores/useAuthStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { onNewCheckinAck, scopeKey, trailingRange, type RecordScope } from './recordRules';
import { readProtocolHistory, readProtocolToday, readStaffProductions, readSubmissionStatus } from './recordsGateway';

function authority(state = useAuthStore.getState()) {
  const profile = state.profile;
  return JSON.stringify([state.user?.uid, state.isLocked, profile?.role, profile?.status, profile?.consentVersion,
    [...(profile?.productionIds ?? [])].sort(), state.contextSource === 'BLOCKED']);
}

let authGeneration = 0;
let productionGeneration = 0;
const catalogInvalidators = new Set<() => void>();
const recordInvalidators = new Set<() => void>();
function invalidateProduction() {
  productionGeneration++;
  recordInvalidators.forEach(invalidate => invalidate());
}
useAuthStore.subscribe((state, previous) => {
  if (authority(state) !== authority(previous)) {
    authGeneration++;
    catalogInvalidators.forEach(invalidate => invalidate());
    invalidateProduction();
  } else if (state.profile?.activeProductionId !== previous.profile?.activeProductionId) {
    invalidateProduction();
  }
});
useSettingsStore.subscribe((state, previous) => {
  if (state.activeProductionId !== previous.activeProductionId) invalidateProduction();
});

type Entry<T> = { controller: AbortController; promise: Promise<T>; refCount: number; settled: boolean };
type RecordState<T> = { state: 'loading' | 'error' | 'idle' } | { state: 'success'; data: T };

function createRecordQueries<Scope, T>(
  getKey: (scope: Scope) => string,
  read: (scope: Scope, signal: AbortSignal) => Promise<T>,
  invalidators: Set<() => void>,
  matchesAck?: (scope: Scope, ack: Parameters<Parameters<typeof onNewCheckinAck>[0]>[0]) => boolean,
) {
  const cache = new Map<string, { scope: Scope; data: T }>();
  const inFlight = new Map<string, { scope: Scope; entry: Entry<T> }>();
  const revisions = new Map<string, number>();
  const listeners = new Set<() => void>();

  function drop(match: (scope: Scope) => boolean) {
    const affected = new Set<string>();
    for (const [key, row] of cache) if (match(row.scope)) { cache.delete(key); affected.add(key); }
    for (const [key, row] of inFlight) if (match(row.scope)) {
      row.entry.controller.abort();
      inFlight.delete(key);
      affected.add(key);
    }
    for (const key of affected) revisions.set(key, (revisions.get(key) ?? 0) + 1);
    listeners.forEach(listener => listener());
  }
  invalidators.add(() => { drop(() => true); revisions.clear(); });
  if (matchesAck) onNewCheckinAck(ack => drop(scope => matchesAck(scope, ack)));

  function subscribe(scope: Scope, key: string, onResult: (result: RecordState<T>) => void) {
    const hit = cache.get(key);
    if (hit) { onResult({ state: 'success', data: hit.data }); return () => {}; }
    let entry = inFlight.get(key)?.entry;
    if (!entry) {
      const controller = new AbortController();
      const revision = revisions.get(key) ?? 0;
      const pending: Entry<T> = { controller, refCount: 0, settled: false,
        promise: Promise.resolve().then(() => {
          controller.signal.throwIfAborted();
          return read(scope, controller.signal);
        }).then(data => {
          if (inFlight.get(key)?.entry === pending && revision === (revisions.get(key) ?? 0)) cache.set(key, { scope, data });
          return data;
        }).finally(() => {
          pending.settled = true;
          if (inFlight.get(key)?.entry === pending) inFlight.delete(key);
        }),
      };
      entry = pending;
      inFlight.set(key, { scope, entry });
    }
    const request = entry;
    request.refCount++;
    let released = false;
    const current = () => !released && !request.controller.signal.aborted;
    void request.promise.then(data => {
      if (current() && cache.get(key)?.data === data) onResult({ state: 'success', data });
    }, () => { if (current()) onResult({ state: 'error' }); });
    return () => {
      if (released) return;
      released = true;
      if (--request.refCount === 0 && !request.settled) {
        if (inFlight.get(key)?.entry === request) inFlight.delete(key);
        request.controller.abort();
      }
    };
  }

  function listen(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }

  return function useQuery(scope: Scope | null) {
    const snapshot = () => {
      const key = scope === null ? '' : getKey(scope);
      return JSON.stringify([key, revisions.get(key) ?? 0]);
    };
    const version = useSyncExternalStore(listen, snapshot);
    const key = scope === null ? '' : getKey(scope);
    const [result, setResult] = useState<{ version: string; value: RecordState<T> }>();
    const [retry, setRetry] = useState(0);
    useEffect(() => {
      if (scope === null) return;
      setResult(undefined);
      return subscribe(scope, key, value => setResult({ version, value }));
    }, [key, scope, version, retry]);
    const hit = cache.get(key);
    const value: RecordState<T> = hit ? { state: 'success', data: hit.data } :
      result?.version === version ? result.value : { state: scope === null ? 'idle' : 'loading' };
    return { ...value, retry: () => setRetry(value => value + 1) };
  };
}

export function createScopedRecordQueries<T>(kind: string, read: (productionId: string, signal: AbortSignal) => Promise<T>) {
  const useQuery = createRecordQueries(
    (scope: RecordScope) => scopeKey(scope, kind, productionGeneration),
    (scope, signal) => read(scope.productionId, signal),
    recordInvalidators,
    (scope, ack) => scope.uid === ack.userId && scope.productionId === ack.productionId &&
      (kind === 'today' || kind === 'history' || scope.start <= ack.date && scope.end >= ack.date),
  );
  return function useScopedQuery(scope: RecordScope | null) {
    const { uid, productionId, start, end } = scope ?? {};
    const stableScope = useMemo(() => uid && productionId && start && end ? { uid, productionId, start, end } : null,
      [uid, productionId, start, end]);
    return useQuery(stableScope);
  };
}

const today = createScopedRecordQueries('today', readProtocolToday);
const history = createScopedRecordQueries('history', readProtocolHistory);
const staffDaily = createScopedRecordQueries('status-daily', (id, signal) => readSubmissionStatus(id, 1, signal));
const staffWeekly = createScopedRecordQueries('status-weekly', (id, signal) => readSubmissionStatus(id, 7, signal));
const productions = createRecordQueries((uid: string) => JSON.stringify([uid, authGeneration]),
  (_uid, signal) => readStaffProductions(signal), catalogInvalidators);

export function useActorRecordsScope(productionId: string | undefined, days: number, enabled = true) {
  const uid = useAuthStore(state => state.user?.uid);
  const approved = useAuthStore(state => !state.isLocked && state.contextSource !== 'BLOCKED' &&
    state.profile?.role === 'actor' && state.profile.status === 'approved');
  const assigned = useAuthStore(state => state.profile?.productionIds);
  return enabled && approved && uid && productionId && assigned?.includes(productionId)
    ? { uid, productionId, ...trailingRange(days) } : null;
}

function useStaffUid(productionId?: string) {
  return useAuthStore(state => {
    const { profile, user, isLocked, contextSource } = state;
    if (isLocked || contextSource === 'BLOCKED' || profile?.status !== 'approved') return null;
    const allowed = profile.role === 'admin' || (profile.role === 'staff' || profile.role === 'trainer') &&
      (productionId === undefined || profile.productionIds?.includes(productionId));
    return allowed ? user?.uid ?? null : null;
  });
}

export function useTodayStatus(productionId: string | undefined, enabled: boolean) {
  return today(useActorRecordsScope(productionId, 1, enabled));
}

export function useActorHistory(productionId: string | undefined, enabled: boolean) {
  return history(useActorRecordsScope(productionId, 28, enabled));
}

export function useSubmissionStatus(productionId: string, days: 1 | 7) {
  const uid = useStaffUid(productionId);
  const scope = uid && productionId ? { uid, productionId, ...trailingRange(days) } : null;
  const daily = staffDaily(days === 1 ? scope : null);
  const weekly = staffWeekly(days === 7 ? scope : null);
  return days === 1 ? daily : weekly;
}

export function useStaffProductions() {
  return productions(useStaffUid());
}
