// ─── Local state key ───────────────────────────────────────────────────────────
const CHECKIN_KEY = 'actorology_checkin';
const TODAY_METRICS_KEY = 'actorology_today_metrics';

interface LocalCheckin {
  date: string;          // 'YYYY-MM-DD'
  answers: Record<string, number | string>;
}

interface CachedTodayMetrics<T> {
  date: string;
  productionId: string;
  metrics: T;
}

export function getTodayStr() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getLocalCheckin(): LocalCheckin | null {
  try {
    const raw = localStorage.getItem(CHECKIN_KEY);
    if (!raw) return null;
    const parsed: LocalCheckin = JSON.parse(raw);
    
    // Validate date
    if (parsed.date !== getTodayStr()) return null;

    // Validate essential structure for the new engine
    const requiredKeys = ['bodySoreness', 'stuntIntensity', 'emotionalLoad', 'focusLevel', 'sleepQuality', 'sleepDuration'];
    const hasAllKeys = requiredKeys.every(k => k in (parsed.answers || {}));
    
    if (!hasAllKeys) {
      console.warn('[Storage] Legacy data detected, clearing for new engine compatibility.');
      localStorage.removeItem(CHECKIN_KEY);
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export function saveLocalCheckin(answers: Record<string, number | string>) {
  const entry: LocalCheckin = { date: getTodayStr(), answers };
  localStorage.setItem(CHECKIN_KEY, JSON.stringify(entry));
}

export function saveTodayMetricsCache<T>(productionId: string, metrics: T) {
  try {
    const entry: CachedTodayMetrics<T> = {
      date: getTodayStr(),
      productionId,
      metrics,
    };
    sessionStorage.setItem(TODAY_METRICS_KEY, JSON.stringify(entry));
  } catch {
    // Session cache is a UI fallback only.
  }
}

export function getTodayMetricsCache<T>(productionId: string): T | null {
  try {
    const raw = sessionStorage.getItem(TODAY_METRICS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedTodayMetrics<T>;
    if (parsed.date !== getTodayStr()) return null;
    if (parsed.productionId !== productionId) return null;
    return parsed.metrics;
  } catch {
    return null;
  }
}
