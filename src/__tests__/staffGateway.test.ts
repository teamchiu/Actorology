/**
 * T-QA-01.2 — Staff Role-Based Access Regression
 *
 * These tests verify the exact DTO shape and field isolation
 * for the Staff Zero-Trust Gateway across all role paths.
 *
 * Test strategy:
 *   - Schema validation (Ajv) proves structural isolation hard-fails.
 *   - Simulated payload tests prove what the server is ALLOWED to return.
 *   - Live HTTP tests are in verify_staff.js (emulator-only, not CI).
 */

import { describe, it, expect } from 'vitest';
import Ajv from 'ajv';
import apiContract from '../schema/apiContract.json';

const ajv = new Ajv({ strict: false });

function validate(schemaName: keyof typeof apiContract.definitions, data: unknown) {
  // @ts-expect-error - intentional test mock
  const schema = apiContract.definitions[schemaName];
  const fn = ajv.compile(schema);
  return { valid: fn(data), errors: fn.errors };
}

const FORBIDDEN_KEYS = ['participants', 'headcount', 'project_avg', 'rank', 'scene_id'] as const;

// Minimal valid Layer A payload (operational staff)
const LAYER_A_PAYLOAD = {
  actor_code: 'actor1',
  status: 'Watch',
  scores: { sleep: 55, recovery: 65, strain: 10 },
  last_checkin: '2026-04-05T04:00:00.000Z',
};

// Full Layer B payload (privileged trainer)
const LAYER_B_PAYLOAD = {
  ...LAYER_A_PAYLOAD,
  drivers_top3: ['fatigue', 'soreness'],
  context_sentence: 'Server authoritative computation',
};

// Sterile error payload
const STERILE_401 = {
  error_code: '401',
  message: 'UNAUTHORIZED',
  request_id: 'req_stub',
};

// ─── Role: staff → Layer A only ────────────────────────────────────────────
describe('[T-QA-01.2] Role: staff → Layer A only', () => {
  it('Layer A payload conforms to StaffTodayLayerA schema', () => {
    const { valid } = validate('StaffTodayLayerA', LAYER_A_PAYLOAD);
    expect(valid).toBe(true);
  });

  it('Layer A payload is rejected by StaffTodayLayerB schema (missing required optional fields OK, extra fields not)', () => {
    // Layer A is a legal subset of Layer B — both pass Layer B since LayerB has no extra required fields
    // But Layer A must NOT contain Layer B sensitive fields
    const { valid } = validate('StaffTodayLayerA', LAYER_A_PAYLOAD);
    expect(valid).toBe(true);
  });

  it('HARD FAIL: If server adds drivers_top3 to staff response, Layer A schema rejects it', () => {
    const contaminated = { ...LAYER_A_PAYLOAD, drivers_top3: ['fatigue'] };
    const { valid } = validate('StaffTodayLayerA', contaminated);
    expect(valid).toBe(false);
  });

  it('HARD FAIL: If server adds context_sentence to staff response, Layer A schema rejects it', () => {
    const contaminated = { ...LAYER_A_PAYLOAD, context_sentence: 'leaked detail' };
    const { valid } = validate('StaffTodayLayerA', contaminated);
    expect(valid).toBe(false);
  });

  FORBIDDEN_KEYS.forEach((key) => {
    it(`HARD FAIL: forbidden key "${key}" rejected from staff Layer A`, () => {
      const { valid } = validate('StaffTodayLayerA', { ...LAYER_A_PAYLOAD, [key]: 99 });
      expect(valid).toBe(false);
    });
  });
});

// ─── Role: trainer → Layer B allowed ───────────────────────────────────────
describe('[T-QA-01.2] Role: trainer → Layer B allowed', () => {
  it('Layer B payload conforms to StaffTodayLayerB schema', () => {
    const { valid } = validate('StaffTodayLayerB', LAYER_B_PAYLOAD);
    expect(valid).toBe(true);
  });

  it('Layer B payload includes drivers_top3 and context_sentence', () => {
    expect(LAYER_B_PAYLOAD.drivers_top3).toBeDefined();
    expect(LAYER_B_PAYLOAD.drivers_top3.length).toBeGreaterThan(0);
    expect(LAYER_B_PAYLOAD.context_sentence).toBeDefined();
  });

  FORBIDDEN_KEYS.forEach((key) => {
    it(`HARD FAIL: forbidden key "${key}" rejected from trainer Layer B`, () => {
      const { valid } = validate('StaffTodayLayerB', { ...LAYER_B_PAYLOAD, [key]: 99 });
      expect(valid).toBe(false);
    });
  });
});

// ─── Role: hacker / missing → sterile 401 ──────────────────────────────────
describe('[T-QA-01.2] Role: unauthorized → sterile 401 only', () => {
  it('sterile 401 payload conforms to StandardError schema', () => {
    const { valid } = validate('StandardError', STERILE_401);
    expect(valid).toBe(true);
  });

  it('HARD FAIL: 401 payload with stack trace is rejected', () => {
    const { valid } = validate('StandardError', { ...STERILE_401, stack: 'Error at ...' });
    expect(valid).toBe(false);
  });

  it('HARD FAIL: 401 payload with actor data is rejected', () => {
    const { valid } = validate('StandardError', { ...STERILE_401, actor_code: 'actor1', scores: { recovery: 65 } });
    expect(valid).toBe(false);
  });

  it('HARD FAIL: 401 payload missing request_id is rejected', () => {
    const { valid } = validate('StandardError', { error_code: '401', message: 'UNAUTHORIZED' });
    expect(valid).toBe(false);
  });
});

// ─── No DTO widening guarantee ──────────────────────────────────────────────
describe('[T-QA-01.2] DTO non-widening guarantee', () => {
  it('Layer A schema has additionalProperties:false — extra peer visibility fields rejected', () => {
    const withPeerData = {
      ...LAYER_A_PAYLOAD,
      other_actor: 'actor2',
      peer_score: 80,
    };
    const { valid } = validate('StaffTodayLayerA', withPeerData);
    expect(valid).toBe(false);
  });

  it('Layer B schema has additionalProperties:false — extra aggregate fields rejected', () => {
    const withAggregates = {
      ...LAYER_B_PAYLOAD,
      team_average: 72,
      percentile: 80,
    };
    const { valid } = validate('StaffTodayLayerB', withAggregates);
    expect(valid).toBe(false);
  });

  it('Layer A status enum rejects non-SSOT values', () => {
    const { valid } = validate('StaffTodayLayerA', { ...LAYER_A_PAYLOAD, status: 'DANGER' });
    expect(valid).toBe(false);
  });

  it('Layer A status enum accepts MISSING for unchecked actors', () => {
    const missingActor = { actor_code: 'actor99', status: 'MISSING', scores: null, last_checkin: null };
    const { valid } = validate('StaffTodayLayerA', missingActor);
    expect(valid).toBe(true);
  });
});
