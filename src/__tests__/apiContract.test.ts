import { describe, it, expect } from 'vitest';
import Ajv from 'ajv';
import apiContract from '../schema/apiContract.json';

const FORBIDDEN_KEYS = ['participants', 'headcount', 'project_avg', 'rank', 'scene_id'] as const;

const ajv = new Ajv({ strict: false });

describe('legacy contract provenance', () => {
  it('is explicitly deprecated and cannot be mistaken for the daily-check runtime contract', () => {
    expect(apiContract.deprecated).toBe(true);
    expect(apiContract['x-actorology-status']).toBe('LEGACY_NOT_RUNTIME_SOURCE_OF_TRUTH');
    expect(apiContract.description).toContain('does not describe POST /me/daily-check');
  });
});

// ─── Helper ─────────────────────────────────────────────────────────────────
function validate(schemaName: keyof typeof apiContract.definitions, data: unknown) {
  // @ts-expect-error - intentional test mock
  const schema = apiContract.definitions[schemaName];
  const fn = ajv.compile(schema);
  return { valid: fn(data), errors: fn.errors };
}

// ─── 1. TodayResponse ───────────────────────────────────────────────────────
describe('[T-QA-01.1] TodayResponse — Actor allow-list contract', () => {
  it('accepts valid default (no checkin) payload', () => {
    const { valid } = validate('TodayResponse', { status: 'OK', strain: 0 });
    expect(valid).toBe(true);
  });

  it('accepts valid committed payload with scores', () => {
    const { valid } = validate('TodayResponse', {
      status: 'Watch',
      window_id: 'win_123',
      scores: { sleep: 55, recovery: 65, strain: 10 },
      context_sentence: 'Server authoritative computation',
      drivers_top3: ['fatigue', 'soreness'],
      strain_source: 'SYSTEM',
    });
    expect(valid).toBe(true);
  });

  it('rejects status enum outside OK / Watch / Focus', () => {
    const { valid } = validate('TodayResponse', { status: 'RED' });
    expect(valid).toBe(false);
  });

  FORBIDDEN_KEYS.forEach((key) => {
    it(`HARD FAIL: rejects forbidden key "${key}" in TodayResponse`, () => {
      const { valid } = validate('TodayResponse', { status: 'OK', [key]: 'injected' });
      expect(valid).toBe(false);
    });
  });
});

// ─── 2. WindowResponse ──────────────────────────────────────────────────────
describe('[T-QA-01.1] WindowResponse — Actor allow-list contract', () => {
  const validWindow = {
    window_id: 'win_1744596000000',
    anchor_at: '2026-04-05T10:00:00+09:00',
    window_start_at: '2026-04-04T22:00:00+09:00',
    window_end_at: '2026-04-05T22:00:00+09:00',
    is_active: true,
  };

  it('accepts valid WindowResponse', () => {
    const { valid } = validate('WindowResponse', validWindow);
    expect(valid).toBe(true);
  });

  FORBIDDEN_KEYS.forEach((key) => {
    it(`HARD FAIL: rejects forbidden key "${key}" in WindowResponse`, () => {
      const { valid } = validate('WindowResponse', { ...validWindow, [key]: 99 });
      expect(valid).toBe(false);
    });
  });
});

// ─── 3. CheckinResponse ─────────────────────────────────────────────────────
describe('[T-QA-01.1] CheckinResponse — Actor allow-list contract', () => {
  it('accepts valid CheckinResponse', () => {
    const { valid } = validate('CheckinResponse', { success: true, window_id: 'win_123' });
    expect(valid).toBe(true);
  });

  FORBIDDEN_KEYS.forEach((key) => {
    it(`HARD FAIL: rejects forbidden key "${key}" in CheckinResponse`, () => {
      const { valid } = validate('CheckinResponse', { success: true, window_id: 'win_x', [key]: 1 });
      expect(valid).toBe(false);
    });
  });
});

// ─── 4. StandardError ───────────────────────────────────────────────────────
describe('[T-QA-01.1] StandardError — Sterile error contract', () => {
  const validError = { error_code: '401', message: 'UNAUTHORIZED', request_id: 'abc123' };

  it('accepts minimal sterile error payload', () => {
    const { valid } = validate('StandardError', validError);
    expect(valid).toBe(true);
  });

  it('HARD FAIL: rejects error payload with stack trace', () => {
    const { valid } = validate('StandardError', { ...validError, stack: 'Error at line 1' });
    expect(valid).toBe(false);
  });

  it('HARD FAIL: rejects error payload with internal details', () => {
    const { valid } = validate('StandardError', { ...validError, query: 'SELECT *', table: 'actors' });
    expect(valid).toBe(false);
  });

  it('requires error_code, message, request_id', () => {
    expect(validate('StandardError', { error_code: '400' }).valid).toBe(false);
    expect(validate('StandardError', { error_code: '400', message: 'Bad' }).valid).toBe(false);
  });
});

// ─── 5. Staff Gateway Layer A ───────────────────────────────────────────────
describe('[T-QA-01.1] StaffTodayLayerA — Operational staff allow-list', () => {
  const validLayerA = {
    actor_code: 'actor1',
    status: 'Watch',
    scores: { sleep: 55, recovery: 65, strain: 10 },
    last_checkin: '2026-04-05T10:00:00.000Z',
  };

  it('accepts valid Layer A payload', () => {
    const { valid } = validate('StaffTodayLayerA', validLayerA);
    expect(valid).toBe(true);
  });

  it('HARD FAIL: rejects Layer A payload containing Layer B field "drivers_top3"', () => {
    const { valid } = validate('StaffTodayLayerA', { ...validLayerA, drivers_top3: ['fatigue'] });
    expect(valid).toBe(false);
  });

  it('HARD FAIL: rejects Layer A payload containing Layer B field "context_sentence"', () => {
    const { valid } = validate('StaffTodayLayerA', { ...validLayerA, context_sentence: 'Server authoritative computation' });
    expect(valid).toBe(false);
  });

  FORBIDDEN_KEYS.forEach((key) => {
    it(`HARD FAIL: rejects forbidden key "${key}" in StaffTodayLayerA`, () => {
      const { valid } = validate('StaffTodayLayerA', { ...validLayerA, [key]: 99 });
      expect(valid).toBe(false);
    });
  });
});

// ─── 6. Staff Gateway Layer B ───────────────────────────────────────────────
describe('[T-QA-01.1] StaffTodayLayerB — Privileged trainer allow-list', () => {
  const validLayerB = {
    actor_code: 'actor1',
    status: 'Watch',
    scores: { sleep: 55, recovery: 65, strain: 10 },
    last_checkin: '2026-04-05T10:00:00.000Z',
    drivers_top3: ['fatigue', 'soreness'],
    context_sentence: 'Server authoritative computation',
  };

  it('accepts valid Layer B payload', () => {
    const { valid } = validate('StaffTodayLayerB', validLayerB);
    expect(valid).toBe(true);
  });

  FORBIDDEN_KEYS.forEach((key) => {
    it(`HARD FAIL: rejects forbidden key "${key}" in StaffTodayLayerB`, () => {
      const { valid } = validate('StaffTodayLayerB', { ...validLayerB, [key]: 99 });
      expect(valid).toBe(false);
    });
  });
});
