export const LEGACY_DAILY_CHECK_FLOW_VERSION = 'v1';

const CACHE_PREFIX = 'actorlogy:checkin-session:';
const LEGACY_CACHE_KEYS = ['actorology_checkin', 'actorology_today_metrics'] as const;

export interface ActorCacheScope {
  uid: string;
  productionId: string;
  flowVersion?: string;
  dateKey?: string;
}

interface ScopedCacheEnvelope<T> {
  uid: string;
  productionId: string;
  flowVersion: string;
  dateKey: string;
  kind: 'draft' | 'metrics';
  value: T;
}

interface LocalCheckin {
  answers: Record<string, number | string>;
}

function normalizedScope(scope: ActorCacheScope) {
  return {
    uid: scope.uid.trim(),
    productionId: scope.productionId.trim(),
    flowVersion: scope.flowVersion || LEGACY_DAILY_CHECK_FLOW_VERSION,
    dateKey: scope.dateKey || getTodayStr(),
  };
}

function encodedPart(value: string) {
  return encodeURIComponent(value);
}

export function buildActorCheckinCacheKey(scope: ActorCacheScope, kind: 'draft' | 'metrics') {
  const normalized = normalizedScope(scope);
  return [
    CACHE_PREFIX.slice(0, -1),
    encodedPart(normalized.uid),
    encodedPart(normalized.productionId),
    encodedPart(normalized.flowVersion),
    encodedPart(normalized.dateKey),
    kind,
  ].join(':');
}

export function getTodayStr() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function removeLegacyUnscopedCaches() {
  for (const key of LEGACY_CACHE_KEYS) {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  }
}

function readScopedValue<T>(storage: Storage, scope: ActorCacheScope, kind: 'draft' | 'metrics'): T | null {
  removeLegacyUnscopedCaches();
  const normalized = normalizedScope(scope);
  const key = buildActorCheckinCacheKey(normalized, kind);
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ScopedCacheEnvelope<T>;
    if (
      parsed.uid !== normalized.uid ||
      parsed.productionId !== normalized.productionId ||
      parsed.flowVersion !== normalized.flowVersion ||
      parsed.dateKey !== normalized.dateKey ||
      parsed.kind !== kind
    ) {
      storage.removeItem(key);
      return null;
    }
    return parsed.value;
  } catch {
    storage.removeItem(key);
    return null;
  }
}

function writeScopedValue<T>(storage: Storage, scope: ActorCacheScope, kind: 'draft' | 'metrics', value: T) {
  const normalized = normalizedScope(scope);
  const envelope: ScopedCacheEnvelope<T> = { ...normalized, kind, value };
  storage.setItem(buildActorCheckinCacheKey(normalized, kind), JSON.stringify(envelope));
}

export function getLocalCheckin(scope: ActorCacheScope): LocalCheckin | null {
  const cached = readScopedValue<LocalCheckin>(sessionStorage, scope, 'draft');
  if (!cached) return null;
  const requiredKeys = ['bodySoreness', 'stuntIntensity', 'emotionalLoad', 'focusLevel', 'sleepQuality', 'sleepDuration'];
  if (!requiredKeys.every((key) => key in (cached.answers || {}))) {
    sessionStorage.removeItem(buildActorCheckinCacheKey(scope, 'draft'));
    return null;
  }
  return cached;
}

export function saveLocalCheckin(scope: ActorCacheScope, answers: Record<string, number | string>) {
  writeScopedValue(sessionStorage, scope, 'draft', { answers });
}

export function saveTodayMetricsCache<T>(scope: ActorCacheScope, metrics: T) {
  try {
    writeScopedValue(sessionStorage, scope, 'metrics', metrics);
  } catch {
    // Session cache is a UI fallback only.
  }
}

export function getTodayMetricsCache<T>(scope: ActorCacheScope): T | null {
  return readScopedValue<T>(sessionStorage, scope, 'metrics');
}

function removeMatchingActorCaches(storage: Storage, predicate: (key: string) => boolean) {
  const keys: string[] = [];
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (key?.startsWith(CACHE_PREFIX) && predicate(key)) keys.push(key);
  }
  keys.forEach((key) => storage.removeItem(key));
}

export function clearActorSessionCaches(uid: string, productionId?: string) {
  const ownerSegment = `:${encodedPart(uid)}:`;
  const productionSegment = productionId ? `:${encodedPart(productionId)}:` : '';
  const matches = (key: string) => key.includes(ownerSegment) && (!productionSegment || key.includes(productionSegment));
  removeMatchingActorCaches(localStorage, matches);
  removeMatchingActorCaches(sessionStorage, matches);
  removeLegacyUnscopedCaches();
}

export function purgeForeignActorSessionCaches(currentUid: string) {
  const ownerSegment = `:${encodedPart(currentUid)}:`;
  removeMatchingActorCaches(localStorage, (key) => !key.includes(ownerSegment));
  removeMatchingActorCaches(sessionStorage, (key) => !key.includes(ownerSegment));
  removeLegacyUnscopedCaches();
}
