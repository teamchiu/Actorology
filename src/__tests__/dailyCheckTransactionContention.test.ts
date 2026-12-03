import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { NextFunction, Request, Response } from 'express';

const state = vi.hoisted(() => ({
  records: new Map<string, Record<string, unknown>>(), candidates: new Set<string>(), events: [] as string[],
  transactions: 0, concurrency: false, arrived: 0, release: () => {}, ready: Promise.resolve(),
  winnerRelease: () => {}, winnerReady: Promise.resolve(),
  inject: undefined as Record<string, unknown> | undefined, injectLegacy: undefined as Record<string, unknown> | undefined,
  error: Object.assign(new Error('10 ABORTED: Transaction lock timeout.'), { code: 10 }) as Error & { code: unknown },
  readFailure: false,
}));
vi.mock('../../functions/src/helpers', () => ({
  localDateStr: () => '2026-10-02', currentWeekStartKst: vi.fn(), isNonActorRole: vi.fn(),
  db: () => ({
    doc: (path: string) => ({ path, get: async () => {
      if (state.readFailure && state.transactions && path.startsWith('checkins/')) throw new Error('SYNTHETIC_READ_FAILURE');
      return { data: () => state.records.get(path), exists: state.records.has(path) };
    } }),
    runTransaction: async (callback: (tx: unknown) => Promise<unknown>) => {
      const ordinal = state.transactions++;
      if (state.concurrency) {
        if (++state.arrived === 20) state.release();
        await state.ready;
        if (ordinal > 0) { await state.winnerReady; throw state.error; }
        const result = await callback({ get: async (ref: { path: string }) => ({ data: () => state.records.get(ref.path) }),
          create: (ref: { path: string }, record: Record<string, unknown>) => { state.records.set(ref.path, record); state.events.push('authority'); } });
        state.events.push('commit'); state.winnerRelease(); return result;
      }
      if (state.inject) state.records.set('checkins/dc2:synthetic-contention:synthetic-prod:2026-10-02', state.inject);
      if (state.injectLegacy) state.records.set('checkins/synthetic-contention_2026-10-02', state.injectLegacy);
      throw state.error;
    },
  }),
}));
vi.mock('../../functions/src/rateLimit', () => ({ assertRateLimit: vi.fn(), DAILY_CHECK_RATE_LIMIT: {}, HEALTH_RECORD_RATE_LIMIT: {}, GROWTH_RATE_LIMIT: {} }));
vi.mock('../../functions/src/writePath/featureGates', () => ({ getCanonicalWriteFeatureGates: () => ({ canonicalWriteEnabled: false }) }));
vi.mock('../../functions/src/writePath/canonicalWriteCoordinator', () => ({ coordinateEmulatorCanonicalWrite: async () => {
  const authority = [...state.records.keys()].some(p => p.startsWith('checkins/'));
  if (!authority) throw new Error('SYNTHETIC_CANDIDATE_WITHOUT_AUTHORITY');
  state.candidates.add('synthetic-exact-candidate'); state.events.push('candidate');
} }));
import { meRouter } from '../../functions/src/routes/me';
const layers = meRouter.stack as unknown as { route?: { path: string; stack: { handle: (req: Request, res: Response, next: NextFunction) => Promise<void> }[] } }[];
const handler = layers.find(layer => layer.route?.path === '/me/daily-check')!.route!.stack[0].handle;
const record = () => ({ userId: 'synthetic-contention', productionId: 'synthetic-prod', date: '2026-10-02',
  answers: {}, metrics: { date: '2026-10-02', questionnaireVersion: 'ASDC_MORNING_V1' }, questionnaireVersion: 'ASDC_MORNING_V1' });
async function invoke(body = {}) {
  const json = vi.fn(), next = vi.fn();
  const res = { locals: { uid: 'synthetic-contention', requesterProfile: { uid: 'synthetic-contention', role: 'actor', status: 'approved', productionIds: ['synthetic-prod'] } }, json, status: vi.fn() };
  await handler({ body: { productionId: 'synthetic-prod', date: '1999-01-01', questionnaireVersion: 'ASDC_MORNING_V1',
    clientCapability: 'daily_check_scoped_identity_v1', answers: {}, ...body } } as Request, res as unknown as Response, next);
  return { json, next };
}
describe('authoritative contention correction — UNIT injected SDK failure, not emulator', () => {
  beforeEach(() => {
    state.records.clear(); state.candidates.clear(); state.events.length = 0; state.transactions = 0; state.arrived = 0;
    state.concurrency = false; state.inject = undefined; state.injectLegacy = undefined; state.readFailure = false;
    state.ready = new Promise(resolve => { state.release = resolve; });
    state.winnerReady = new Promise(resolve => { state.winnerRelease = resolve; });
    state.error = Object.assign(new Error('10 ABORTED: Transaction lock timeout.'), { code: 10 });
    state.records.set('users/synthetic-contention/consents/v1', { accepted: true, consentVersion: 'v1', consentType: 'daily_check_privacy', acceptedAt: '2026-01-01' });
    // Frozen transaction reconciliation remains required on the non-Pilot path.
    vi.stubEnv('ACTOROLOGY_DAILY_CHECK_RATE_LIMIT_MODE', 'LEGACY_TRANSACTIONAL');
    vi.stubEnv('ACTOROLOGY_DAILY_CHECK_STORAGE_MODE', 'SCOPED_DC2');
  });
  afterEach(() => vi.unstubAllEnvs());
  it('20 requests reconcile 19 ABORTED losers to one committed exact winner', async () => {
    state.concurrency = true;
    const responses = await Promise.all(Array.from({ length: 20 }, () => invoke()));
    expect(responses.map(r => r.next.mock.calls.map(([error]) => (error as Error).message))).toEqual(Array.from({ length: 20 }, () => []));
    expect(responses.filter(r => r.next.mock.calls.length)).toHaveLength(0);
    for (const response of responses) expect(response.json).toHaveBeenCalledWith(expect.objectContaining({ success: true,
      userId: 'synthetic-contention', productionId: 'synthetic-prod', date: '2026-10-02' }));
    expect([...state.records.keys()].filter(p => p.startsWith('checkins/'))).toHaveLength(1);
    expect(state.candidates.size).toBe(1); expect(state.transactions).toBe(20);
    expect(state.events.indexOf('commit')).toBeLessThan(state.events.indexOf('candidate'));
  });
  it.each(['userId', 'productionId', 'date'])('rejects contention reconciliation with wrong %s', async field => {
    state.inject = { ...record(), [field]: 'wrong' };
    const response = await invoke(); expect(response.next).toHaveBeenCalledWith(state.error);
    expect(response.json).not.toHaveBeenCalled(); expect(state.candidates.size).toBe(0);
  });
  it.each([{ metrics: null }, { metrics: { date: '2026-10-01' } }, { answers: null }, { answers: [] }])('rejects corrupt exact-looking authority %j', async change => {
    state.inject = { ...record(), ...change };
    const response = await invoke(); expect(response.next).toHaveBeenCalledWith(state.error);
    expect(response.json).not.toHaveBeenCalled(); expect(state.candidates.size).toBe(0);
  });
  it('missing authority preserves the original failure and creates no candidate', async () => {
    expect((await invoke()).next).toHaveBeenCalledWith(state.error); expect(state.candidates.size).toBe(0); expect(state.transactions).toBe(1);
  });
  it.each([10, '10', 'ABORTED'])('only structured ABORTED code %s reuses the exact scoped authority', async code => {
    state.error = Object.assign(new Error('opaque SDK error'), { code }); state.inject = record();
    expect((await invoke()).next).not.toHaveBeenCalled(); expect(state.transactions).toBe(1);
  });
  it('a failed read preserves the original SDK failure, not the lookup error', async () => {
    state.readFailure = true; state.inject = record();
    expect((await invoke()).next).toHaveBeenCalledWith(state.error); expect(state.candidates.size).toBe(0);
  });
  it('dual authoritative records remain invalid after contention', async () => {
    state.inject = record(); state.injectLegacy = record();
    expect((await invoke()).next).toHaveBeenCalledWith(state.error); expect(state.candidates.size).toBe(0);
  });
  it('a malformed stored Morning response cannot be reused', async () => {
    state.inject = { ...record(), answers: { fatigue_current: { responseState: 'ANSWERED', value: 11 } } };
    expect((await invoke()).next).toHaveBeenCalledWith(state.error); expect(state.candidates.size).toBe(0);
  });
  it.each([7, 16, 3, 9, 13, 14, 4, undefined, 'INTERNAL', 'UNAVAILABLE'])('never reconciles unrelated SDK code %s even if a record appears', async code => {
    state.error = Object.assign(new Error('Transaction lock timeout'), { code }); state.inject = record();
    const response = await invoke(); expect(response.next).toHaveBeenCalledWith(state.error);
    expect(response.json).not.toHaveBeenCalled(); expect(state.candidates.size).toBe(0);
  });
  it.each(['LEGACY_COMPAT', 'ROLLING_COMPAT', 'SCOPED_DC2'])('reuses a valid same-production legacy record in %s without migration', async mode => {
    vi.stubEnv('ACTOROLOGY_DAILY_CHECK_STORAGE_MODE', mode); state.injectLegacy = record();
    const response = await invoke(); expect(response.next).not.toHaveBeenCalled();
    expect(response.json).toHaveBeenCalledWith(expect.objectContaining({ existing: true }));
    expect([...state.records.keys()].filter(p => p.startsWith('checkins/'))).toEqual(['checkins/synthetic-contention_2026-10-02']);
  });
  it('preserves the winning answer payload and never overwrites with the loser', async () => {
    state.inject = { ...record(), answers: { fatigue_current: { responseState: 'ANSWERED', value: 2 } } };
    const before = structuredClone(state.inject);
    const response = await invoke({ answers: { fatigue_current: { responseState: 'ANSWERED', value: 9 } } });
    expect(response.next).not.toHaveBeenCalled(); expect(state.inject).toEqual(before); expect(state.transactions).toBe(1);
  });
});
