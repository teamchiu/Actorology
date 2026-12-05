import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { dailyCheckId } from '../../functions/src/dailyCheckIdentity';

const state = vi.hoisted(() => ({ records: new Map<string, Record<string, unknown>>(), tail: Promise.resolve(), date: '2026-09-20', transactionFailure: false }));
vi.mock('../../functions/src/helpers', () => {
  const snapshot = (path: string) => ({ exists: state.records.has(path), data: () => state.records.get(path) });
  const doc = (path: string) => ({ path, get: async () => snapshot(path) });
  const query = { where: () => query, orderBy: () => query, limit: () => query, get: async () => ({ docs: [] }) };
  return {
    localDateStr: () => state.date, currentWeekStartKst: () => '2026-09-14', isNonActorRole: () => false,
    toStringList: () => [], toRecordList: () => [],
    db: () => ({ doc, collection: () => query, runTransaction: (fn: (tx: unknown) => Promise<unknown>) => {
      if (state.transactionFailure) return Promise.reject(new Error('SYNTHETIC_TRANSACTION_FAILURE'));
      const result = state.tail.then(() => fn({
        get: async (ref: { path: string }) => snapshot(ref.path),
        create: (ref: { path: string }, data: Record<string, unknown>) => {
          if (state.records.has(ref.path)) throw new Error('ALREADY_EXISTS');
          state.records.set(ref.path, data);
        },
      }));
      state.tail = result.then(() => undefined, () => undefined);
      return result;
    } }),
  };
});
vi.mock('../../functions/src/rateLimit', () => ({ assertRateLimit: vi.fn(), DAILY_CHECK_RATE_LIMIT: {}, HEALTH_RECORD_RATE_LIMIT: {}, GROWTH_RATE_LIMIT: {} }));
vi.mock('../../functions/src/serviceConsent', () => ({ REQUIRED_SERVICE_CONSENT_VERSION: 'test', validateRequiredServiceConsent: () => null }));
vi.mock('../../functions/src/writePath/canonicalWriteCoordinator', () => ({ coordinateEmulatorCanonicalWrite: vi.fn() }));
import { meRouter } from '../../functions/src/routes/me';
import { assertRateLimit } from '../../functions/src/rateLimit';
import { coordinateEmulatorCanonicalWrite } from '../../functions/src/writePath/canonicalWriteCoordinator';

const handler = meRouter.stack.find((layer) => layer.route?.path === '/me/daily-check')!.route!.stack[0].handle;
async function submit(productionId: string, energyLevel = 3, capable = true) {
  const json = vi.fn();
  const next = vi.fn();
  await handler({ body: { productionId, clientCapability: capable ? 'daily_check_scoped_identity_v1' : undefined, date: '1999-01-01', answers: {
    perceivedRecovery: 3, fatigue: 3, mentalTension: 3, energyLevel, sceneDemand: 3, focusArea: 'General',
  } } } as never, { locals: { uid: 'actor', requesterProfile: {
    uid: 'actor', role: 'actor', status: 'approved', productionIds: ['A', 'B'],
  } }, json } as never, next);
  if (next.mock.calls.length) throw next.mock.calls[0][0];
  return json.mock.calls[0][0];
}
const legacy = (productionId: string) => ({ userId: 'actor', productionId, date: '2026-09-20', metrics: { date: '2026-09-20', readiness: 17 } });
describe('production-scoped Daily Check handler (synthetic transaction store)', () => {
  beforeAll(() => { vi.stubEnv('ACTOROLOGY_DAILY_CHECK_STORAGE_MODE', 'SCOPED_DC2'); });
  afterAll(() => { vi.unstubAllEnvs(); });
  beforeEach(() => { state.records.clear(); state.tail = Promise.resolve(); state.date = '2026-09-20';
    state.transactionFailure = false; vi.clearAllMocks(); vi.stubEnv('ACTOROLOGY_DAILY_CHECK_STORAGE_MODE', 'SCOPED_DC2'); });
  it.each(['LEGACY_COMPAT', 'ROLLING_COMPAT', 'SCOPED_DC2'])('%s: transaction failure prevents authoritative and canonical writes', async (mode) => {
    vi.stubEnv('ACTOROLOGY_DAILY_CHECK_STORAGE_MODE', mode);
    state.transactionFailure = true;
    await expect(submit('A')).rejects.toThrow('SYNTHETIC_TRANSACTION_FAILURE');
    expect(state.records.size).toBe(0);
    expect(coordinateEmulatorCanonicalWrite).not.toHaveBeenCalled();
  });
  it.each(['LEGACY_COMPAT', 'ROLLING_COMPAT', 'SCOPED_DC2'])('%s: rate rejection prevents authoritative and canonical writes', async (mode) => {
    vi.stubEnv('ACTOROLOGY_DAILY_CHECK_STORAGE_MODE', mode);
    vi.mocked(assertRateLimit).mockRejectedValueOnce(new Error('RATE_LIMITED'));
    await expect(submit('A')).rejects.toThrow('RATE_LIMITED');
    expect(state.records.size).toBe(0);
    expect(coordinateEmulatorCanonicalWrite).not.toHaveBeenCalled();
  });
  it.each(['LEGACY_COMPAT', 'ROLLING_COMPAT', 'SCOPED_DC2'])('%s: corruption prevents canonical writes', async (mode) => {
    vi.stubEnv('ACTOROLOGY_DAILY_CHECK_STORAGE_MODE', mode);
    state.records.set('checkins/actor_2026-09-20', { ...legacy('A'), userId: 'other' });
    await expect(submit('A')).rejects.toThrow('DAILY_CHECK_EXISTING_RECORD_INVALID');
    expect(state.records.size).toBe(1);
    expect(coordinateEmulatorCanonicalWrite).not.toHaveBeenCalled();
  });
  it.each(['ROLLING_COMPAT', 'SCOPED_DC2'])('%s: stale client rejection cannot create a canonical candidate', async (mode) => {
    vi.stubEnv('ACTOROLOGY_DAILY_CHECK_STORAGE_MODE', mode);
    state.records.set(`checkins/${dailyCheckId('actor', 'A', '2026-09-20')}`, legacy('A'));
    await expect(submit('A', 3, false)).rejects.toThrow('CLIENT_UPGRADE_REQUIRED');
    expect(state.records.size).toBe(1);
    expect(coordinateEmulatorCanonicalWrite).not.toHaveBeenCalled();
  });
  it('A: concurrent same-production retries create once and return the same metrics', async () => {
    const responses = await Promise.all([submit('A'), submit('A')]);
    expect(state.records.size).toBe(1);
    expect(responses.map((r) => r.existing).sort()).toEqual([false, true]);
    expect(responses[0].metrics).toEqual(responses[1].metrics);
    expect(responses[0].date).toBe('2026-09-20');
  });
  it('B: separate productions never reuse each other\'s metrics', async () => {
    const a = await submit('A', 1);
    const b = await submit('B', 5);
    expect(state.records.size).toBe(2);
    expect(b.productionId).toBe('B');
    expect(b.metrics).not.toEqual(a.metrics);
    expect((await submit('B')).metrics).toEqual(b.metrics);
  });
  it('C: same-production legacy remains reusable without migration', async () => {
    const record = legacy('A');
    state.records.set('checkins/actor_2026-09-20', record);
    expect((await submit('A')).metrics).toEqual(record.metrics);
    expect(state.records.size).toBe(1);
    expect(state.records.get('checkins/actor_2026-09-20')).toBe(record);
  });
  it('D: other-production legacy is untouched', async () => {
    const record = legacy('A');
    state.records.set('checkins/actor_2026-09-20', record);
    expect((await submit('B')).existing).toBe(false);
    expect(state.records.size).toBe(2);
    expect(state.records.get('checkins/actor_2026-09-20')).toBe(record);
  });
  it.each(['userId', 'productionId', 'date'])('rejects corrupt scoped %s identity', async (field) => {
    state.records.set(`checkins/${dailyCheckId('actor', 'A', '2026-09-20')}`, { ...legacy('A'), [field]: 'wrong' });
    await expect(submit('A')).rejects.toThrow('DAILY_CHECK_EXISTING_RECORD_INVALID');
    expect(state.records.size).toBe(1);
  });
  it('escapes identity delimiters', () => {
    expect(dailyCheckId('a:b', 'c', '2026-09-20')).not.toBe(dailyCheckId('a', 'b:c', '2026-09-20'));
  });
  it('uses the server date helper on each handler submission across KST midnight', async () => {
    const before = await submit('A');
    state.date = '2026-09-21';
    const after = await submit('A');
    expect(before.date).toBe('2026-09-20');
    expect(after.date).toBe('2026-09-21');
    expect(state.records.has(`checkins/${dailyCheckId('actor', 'A', before.date)}`)).toBe(true);
    expect(state.records.has(`checkins/${dailyCheckId('actor', 'A', after.date)}`)).toBe(true);
  });
});
