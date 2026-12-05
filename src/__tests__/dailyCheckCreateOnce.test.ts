import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { NextFunction, Request, Response } from 'express';

const state = vi.hoisted(() => ({ records: new Map<string, Record<string, unknown>>(), creates: 0, transactions: 0,
  candidates: new Set<string>(), events: [] as string[], error: undefined as unknown,
  injected: undefined as Record<string, unknown> | undefined, readFailure: false,
  gate: undefined as Promise<void> | undefined, release: () => {}, legacyReads: 0 }));
vi.mock('../../functions/src/helpers', () => ({ localDateStr: () => '2026-10-02', currentWeekStartKst: vi.fn(), isNonActorRole: vi.fn(),
  db: () => ({ doc: (path: string) => ({ path, get: async () => {
    if (state.readFailure && state.creates && path.startsWith('checkins/')) throw Error('SYNTHETIC_READ_FAILED');
    if (path.includes('_2026-10-02')) state.legacyReads++;
    const value = state.records.get(path); return { exists: !!value, data: () => value };
  }, create: async (record: Record<string, unknown>) => {
    state.creates++; if (state.gate) { if (state.creates === 20) state.release(); await state.gate; }
    if (state.error) { if (state.injected) state.records.set(path, state.injected); throw state.error; }
    if (state.records.has(path)) throw Object.assign(Error('SYNTHETIC_ALREADY_EXISTS'), { code: 6 });
    state.records.set(path, record); state.events.push('authority');
  } }),
  runTransaction: async (callback: (tx: unknown) => Promise<unknown>) => { state.transactions++;
    return callback({ get: async (ref: { path: string }) => ({ data: () => state.records.get(ref.path) }),
      create: (ref: { path: string }, record: Record<string, unknown>) => { state.records.set(ref.path, record); state.events.push('authority'); } }); },
  }) }));
vi.mock('../../functions/src/rateLimit', () => ({ assertRateLimit: vi.fn(), DAILY_CHECK_RATE_LIMIT: {}, HEALTH_RECORD_RATE_LIMIT: {}, GROWTH_RATE_LIMIT: {} }));
vi.mock('../../functions/src/writePath/featureGates', () => ({ getCanonicalWriteFeatureGates: () => ({ canonicalWriteEnabled: false }) }));
vi.mock('../../functions/src/writePath/canonicalWriteCoordinator', () => ({ coordinateEmulatorCanonicalWrite: async () => {
  if (![...state.records.keys()].some(p => p.startsWith('checkins/'))) throw Error('NO_SYNTHETIC_AUTHORITY');
  state.candidates.add('synthetic-candidate'); state.events.push('candidate');
} }));
import { meRouter } from '../../functions/src/routes/me';
const layers = meRouter.stack as unknown as { route?: { path: string; stack: { handle: (req: Request, res: Response, next: NextFunction) => Promise<void> }[] } }[];
const handler = layers.find(x => x.route?.path === '/me/daily-check')!.route!.stack[0].handle;
const scopedPath = 'checkins/dc2:synthetic-create:synthetic-prod:2026-10-02';
const record = () => ({ userId: 'synthetic-create', productionId: 'synthetic-prod', date: '2026-10-02', answers: {},
  metrics: { date: '2026-10-02', questionnaireVersion: 'ASDC_MORNING_V1' }, questionnaireVersion: 'ASDC_MORNING_V1',
  registryVersion: 'AMR-1.0-DRAFT', computedBy: 'server', createdAt: new Date(), updatedAt: new Date() });
async function invoke(body = {}) {
  const json = vi.fn(), next = vi.fn();
  const res = { locals: { uid: 'synthetic-create', requesterProfile: { uid: 'synthetic-create', role: 'actor', status: 'approved', productionIds: ['synthetic-prod'] } }, json, status: vi.fn() };
  await handler({ body: { productionId: 'synthetic-prod', date: '1999-01-01', questionnaireVersion: 'ASDC_MORNING_V1',
    clientCapability: 'daily_check_scoped_identity_v1', answers: {}, ...body } } as Request, res as unknown as Response, next);
  return { json, next };
}
describe('Pilot scoped create-once — deterministic F1–F12 route tests', () => {
  beforeEach(() => {
    state.records.clear(); state.creates = 0; state.transactions = 0; state.candidates.clear(); state.events.length = 0;
    state.error = undefined; state.injected = undefined; state.gate = undefined; state.readFailure = false; state.legacyReads = 0;
    state.records.set('users/synthetic-create/consents/v1', { accepted: true, consentVersion: 'v1', consentType: 'daily_check_privacy', acceptedAt: '2026-01-01' });
    vi.stubEnv('ACTOROLOGY_DAILY_CHECK_RATE_LIMIT_MODE', 'PILOT_IDEMPOTENT_ONLY'); vi.stubEnv('ACTOROLOGY_DAILY_CHECK_STORAGE_MODE', 'SCOPED_DC2');
  });
  afterEach(() => vi.unstubAllEnvs());
  it('F1 CREATE accepts exact authority and uses server date with transaction count 0', async () => {
    const response = await invoke(); expect(response.next).not.toHaveBeenCalled();
    expect(response.json).toHaveBeenCalledWith(expect.objectContaining({ success: true, existing: false, date: '2026-10-02' }));
    expect(state.records.has(scopedPath)).toBe(true); expect(state.creates).toBe(1); expect(state.transactions).toBe(0);
    expect(state.events).toEqual(['authority', 'candidate']);
  });
  it.each([6, '6', 'ALREADY_EXISTS'])('F2 collision %s reuses valid exact authority', async code => {
    state.error = Object.assign(Error('opaque'), { code }); state.injected = record();
    const response = await invoke(); expect(response.next).not.toHaveBeenCalled();
    expect(response.json).toHaveBeenCalledWith(expect.objectContaining({ existing: true })); expect(state.creates).toBe(1); expect(state.transactions).toBe(0);
  });
  it.each(['userId', 'productionId', 'date'])('F3/F4/F5 wrong %s fails with no candidate or overwrite', async field => {
    state.error = Object.assign(Error('collision'), { code: 6 }); state.injected = { ...record(), [field]: 'wrong' };
    const before = structuredClone(state.injected), response = await invoke();
    expect(response.next).toHaveBeenCalledWith(state.error); expect(response.json).not.toHaveBeenCalled(); expect(state.candidates.size).toBe(0);
    expect(state.records.get(scopedPath)).toEqual(before); expect(state.creates).toBe(1);
  });
  it.each([{ answers: [] }, { metrics: null }, { computedBy: 'client' }, { createdAt: null },
    { registryVersion: 'wrong' }, { questionnaireVersion: 'OTHER' }, { answers: { fatigue_current: { responseState: 'ANSWERED', value: 99 } } }])('F6 invalid authority %j rejected', async change => {
    state.error = Object.assign(Error('collision'), { code: 6 }); state.injected = { ...record(), ...change };
    expect((await invoke()).next).toHaveBeenCalledWith(state.error); expect(state.candidates.size).toBe(0);
  });
  it.each([14, '14', 'UNAVAILABLE', 4, '4', 'DEADLINE_EXCEEDED'])('F7 uncertain %s reuses only verified authority', async code => {
    state.error = Object.assign(Error('uncertain'), { code }); state.injected = record();
    expect((await invoke()).next).not.toHaveBeenCalled(); expect(state.creates).toBe(1); expect(state.transactions).toBe(0);
  });
  it.each([6, 14, 4])('F8/F11 %s with absent authority fails and no candidate', async code => {
    state.error = Object.assign(Error('opaque'), { code }); expect((await invoke()).next).toHaveBeenCalledWith(state.error);
    expect(state.candidates.size).toBe(0); expect(state.creates).toBe(1);
  });
  it.each([7, 16, 3, 13, 10, undefined, 'INTERNAL', 'UNKNOWN'])('F9 unrelated error %s never manufactures success', async code => {
    state.error = Object.assign(Error('opaque'), { code }); state.injected = record();
    expect((await invoke()).next).toHaveBeenCalledWith(state.error); expect(state.candidates.size).toBe(0); expect(state.transactions).toBe(0);
  });
  it('F9 failed reconciliation read preserves failure', async () => {
    state.error = Object.assign(Error('uncertain'), { code: 14 }); state.injected = record(); state.readFailure = true;
    expect((await invoke()).next).toHaveBeenCalledWith(state.error); expect(state.candidates.size).toBe(0);
  });
  it('F10 20 differing payloads converge to one first writer, no authority transaction', async () => {
    state.gate = new Promise(resolve => { state.release = resolve; });
    const results = await Promise.all(Array.from({ length: 20 }, (_, i) => invoke({ answers: { fatigue_current: { responseState: 'ANSWERED', value: i % 10 } } })));
    for (const response of results) expect(response.next).not.toHaveBeenCalled();
    expect(state.creates).toBe(20); expect(state.transactions).toBe(0); expect(state.candidates.size).toBe(1);
    expect(state.events.filter(x => x === 'authority')).toHaveLength(1); expect(state.events[0]).toBe('authority');
    expect(state.records.get(scopedPath)?.answers).toEqual({ fatigue_current: { responseState: 'ANSWERED', value: 0 } });
  });
  it('pre-existing exact authority does not create or transact', async () => {
    state.records.set(scopedPath, record()); expect((await invoke()).next).not.toHaveBeenCalled(); expect(state.creates).toBe(0); expect(state.transactions).toBe(0);
  });
  it('corrupt pre-existing authority is not success', async () => {
    state.records.set(scopedPath, { ...record(), answers: [] }); const response = await invoke(); expect(response.next).toHaveBeenCalled(); expect(response.json).not.toHaveBeenCalled(); expect(state.candidates.size).toBe(0);
  });
  it('legacy-only or duplicate authority cannot prove a scoped create outcome', async () => {
    state.error = Object.assign(Error('collision'), { code: 6 }); state.injected = record();
    // Appears only after the pre-write lookup, emulating an unsupported old writer.
    const original = state.records.get.bind(state.records); let calls = 0;
    const spy = vi.spyOn(state.records, 'get').mockImplementation(key => {
      if (key === 'checkins/synthetic-create_2026-10-02' && ++calls > 1) return record(); return original(key);
    });
    expect((await invoke()).next).toHaveBeenCalledWith(state.error); expect(state.candidates.size).toBe(0); spy.mockRestore();
  });
  it.each([
    ['LEGACY_TRANSACTIONAL', 'SCOPED_DC2'], ['PILOT_IDEMPOTENT_ONLY', 'LEGACY_COMPAT'], ['PILOT_IDEMPOTENT_ONLY', 'ROLLING_COMPAT'],
    ['invalid', 'SCOPED_DC2'], ['', 'SCOPED_DC2'], ['PILOT_IDEMPOTENT_ONLY', 'invalid'],
  ])('F12 excluded server config %s/%s ignores client activation hints', async (pilot, storage) => {
    vi.stubEnv('ACTOROLOGY_DAILY_CHECK_RATE_LIMIT_MODE', pilot); vi.stubEnv('ACTOROLOGY_DAILY_CHECK_STORAGE_MODE', storage);
    const response = await invoke({ rateLimitMode: 'PILOT_IDEMPOTENT_ONLY', storageMode: 'SCOPED_DC2', createOnce: true });
    expect(response.next).not.toHaveBeenCalled(); expect(state.creates).toBe(0); expect(state.transactions).toBe(1);
  });
  it('stale capability cannot activate creation even with eligible server config', async () => {
    expect((await invoke({ clientCapability: undefined })).next).toHaveBeenCalled(); expect(state.creates).toBe(0); expect(state.transactions).toBe(0); expect(state.candidates.size).toBe(0);
  });
});
