import { beforeEach, describe, expect, it } from 'vitest';
import {
  buildActorCheckinCacheKey,
  clearActorSessionCaches,
  getTodayMetricsCache,
  purgeForeignActorSessionCaches,
  saveTodayMetricsCache,
} from '../utils/storage';

describe('UID-scoped actor session cache', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('does not expose Actor A cached data after logout and Actor B login', () => {
    const actorA = { uid: 'actor-a', productionId: 'PROD_A', dateKey: '2026-08-04' };
    const actorB = { uid: 'actor-b', productionId: 'PROD_A', dateKey: '2026-08-04' };
    saveTodayMetricsCache(actorA, { privateAnswer: 4 });

    clearActorSessionCaches(actorA.uid);
    purgeForeignActorSessionCaches(actorB.uid);

    expect(getTodayMetricsCache(actorB)).toBeNull();
    expect(sessionStorage.getItem(buildActorCheckinCacheKey(actorA, 'metrics'))).toBeNull();
  });

  it('rejects and removes a cache envelope whose owner does not match the scoped key', () => {
    const actorB = { uid: 'actor-b', productionId: 'PROD_A', dateKey: '2026-08-04' };
    const key = buildActorCheckinCacheKey(actorB, 'metrics');
    sessionStorage.setItem(key, JSON.stringify({
      uid: 'actor-a',
      productionId: actorB.productionId,
      flowVersion: 'v1',
      dateKey: actorB.dateKey,
      kind: 'metrics',
      value: { privateAnswer: 4 },
    }));

    expect(getTodayMetricsCache(actorB)).toBeNull();
    expect(sessionStorage.getItem(key)).toBeNull();
  });
});
