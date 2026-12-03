import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { NextFunction, Request, Response } from 'express';

const state = vi.hoisted(() => ({
  limiter: vi.fn(), candidate: vi.fn(), events: [] as string[],
  records: new Map<string, Record<string, unknown>>(), failTransaction: false,
}));
vi.mock('../../functions/src/helpers', () => ({
  localDateStr: () => '2026-09-30', currentWeekStartKst: vi.fn(), isNonActorRole: vi.fn(),
  db: () => ({
    doc: (path: string) => ({ path, get: async () => ({ exists: state.records.has(path), data: () => state.records.get(path) }),
      create: async (value: Record<string, unknown>) => {
        if (state.failTransaction) throw new Error('SYNTHETIC_FIRESTORE_FAILURE');
        if (state.records.has(path)) throw Object.assign(new Error('ALREADY_EXISTS'), { code: 6 });
        state.records.set(path, value); state.events.push('authority', 'commit');
      },
    }),
    runTransaction: async (callback: (tx: unknown) => Promise<unknown>) => {
      if (state.failTransaction) throw new Error('SYNTHETIC_FIRESTORE_FAILURE');
      const result = await callback({
        get: async (ref: { path: string }) => ({ data: () => state.records.get(ref.path) }),
        create: (ref: { path: string }, value: Record<string, unknown>) => {
          state.events.push('authority'); state.records.set(ref.path, value);
        },
      });
      state.events.push('commit'); return result;
    },
  }),
}));
vi.mock('../../functions/src/rateLimit', () => ({ assertRateLimit: state.limiter,
  DAILY_CHECK_RATE_LIMIT: {}, HEALTH_RECORD_RATE_LIMIT: {}, GROWTH_RATE_LIMIT: {} }));
vi.mock('../../functions/src/writePath/canonicalWriteCoordinator', () => ({
  coordinateEmulatorCanonicalWrite: state.candidate,
}));
vi.mock('../../functions/src/writePath/featureGates', () => ({ getCanonicalWriteFeatureGates: () => ({ canonicalWriteEnabled: false }) }));
import { meRouter } from '../../functions/src/routes/me';

const stack = meRouter.stack as unknown as { route?: { path: string; stack: { handle: (req: Request, res: Response, next: NextFunction) => Promise<void> }[] } }[];
const handler = stack.find(layer => layer.route?.path === '/me/daily-check')!.route!.stack[0].handle;
const actor = { uid: 'synthetic_actor', role: 'actor', status: 'approved', productionIds: ['synthetic_production'] };
const consentPath = 'users/synthetic_actor/consents/v1';
async function invoke(body = {}, profile: unknown = actor) {
  const json = vi.fn(), next = vi.fn();
  const response = { locals: { uid: actor.uid, requesterProfile: profile }, json, status: vi.fn() };
  await handler({ body: { productionId: 'synthetic_production', questionnaireVersion: 'ASDC_MORNING_V1',
    clientCapability: 'daily_check_scoped_identity_v1', answers: {}, ...body } } as Request,
  response as unknown as Response, next);
  return { json, next };
}
describe('Daily Check Pilot integration (UNIT mocks, not emulator)', () => {
  beforeEach(() => {
    vi.clearAllMocks(); state.events.length = 0; state.records.clear(); state.failTransaction = false;
    state.records.set(consentPath, { accepted: true, consentVersion: 'v1', consentType: 'daily_check_privacy', acceptedAt: '2026-01-01' });
    state.candidate.mockImplementation(async () => { state.events.push('candidate'); });
    vi.stubEnv('ACTOROLOGY_DAILY_CHECK_STORAGE_MODE', 'SCOPED_DC2');
    vi.stubEnv('ACTOROLOGY_DAILY_CHECK_RATE_LIMIT_MODE', 'PILOT_IDEMPOTENT_ONLY');
  });
  afterEach(() => vi.unstubAllEnvs());
  it.each([undefined, 'invalid', 'LEGACY_TRANSACTIONAL'])('legacy %s invokes the unchanged limiter', async mode => {
    vi.stubEnv('ACTOROLOGY_DAILY_CHECK_RATE_LIMIT_MODE', mode);
    const result = await invoke(); expect(result.next).not.toHaveBeenCalled();
    expect(state.limiter).toHaveBeenCalledWith('daily_check_actor', actor.uid, {});
  });
  it('Pilot scoped create skips limiter and preserves authority commit then candidate', async () => {
    const result = await invoke(); expect(result.json).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
    expect(state.limiter).not.toHaveBeenCalled(); expect(state.events).toEqual(['authority', 'commit', 'candidate']);
  });
  it.each([null, { ...actor, status: 'pending' }, { ...actor, role: 'staff' }, { ...actor, productionIds: [] }])('rejects absent/unapproved/non-actor/membership context', async profile => {
    const result = await invoke({}, profile); expect(result.next).toHaveBeenCalledWith(expect.objectContaining({ status: 403 }));
    expect(state.events).toEqual([]); expect(state.limiter).not.toHaveBeenCalled();
  });
  it('invalid consent stops before limiter/write/candidate', async () => {
    state.records.set(consentPath, { accepted: false, consentVersion: 'v1' });
    expect((await invoke()).next).toHaveBeenCalledWith(expect.objectContaining({ status: 403 }));
    expect(state.events).toEqual([]);
  });
  it('Morning validation remains a sterile 422', async () => {
    expect((await invoke({ answers: { fatigue_current: { responseState: 'ANSWERED', value: 11 } } })).next)
      .toHaveBeenCalledWith(expect.objectContaining({ status: 422 }));
    expect(state.events).toEqual([]);
  });
  it('client body/capability cannot activate Pilot or select storage mode', async () => {
    vi.stubEnv('ACTOROLOGY_DAILY_CHECK_RATE_LIMIT_MODE', undefined);
    await invoke({ rateLimitMode: 'PILOT_IDEMPOTENT_ONLY', ACTOROLOGY_DAILY_CHECK_RATE_LIMIT_MODE: 'PILOT_IDEMPOTENT_ONLY',
      storageMode: 'LEGACY_COMPAT', clientCapability: { rateLimitMode: 'PILOT_IDEMPOTENT_ONLY' } });
    // Unsupported client is rejected before limiter; a legitimate capable client still invokes it.
    expect(state.events).toEqual([]);
    await invoke({ rateLimitMode: 'PILOT_IDEMPOTENT_ONLY', storageMode: 'LEGACY_COMPAT' });
    expect(state.limiter).toHaveBeenCalledTimes(1);
  });
  it('existing exact record is reused without rewrite/limiter', async () => {
    await invoke(); const prior = [...state.records.entries()]; state.events.length = 0;
    const result = await invoke(); expect(result.json).toHaveBeenCalledWith(expect.objectContaining({ existing: true }));
    expect([...state.records.entries()]).toEqual(prior); expect(state.events).toEqual(['candidate']);
  });
  it('genuine Firestore failure propagates and cannot become 429 or candidate-only', async () => {
    state.failTransaction = true;
    expect((await invoke()).next).toHaveBeenCalledWith(expect.objectContaining({ message: 'SYNTHETIC_FIRESTORE_FAILURE' }));
    expect(state.events).toEqual([]); expect(state.candidate).not.toHaveBeenCalled();
  });
});
