// @vitest-environment jsdom
/**
 * T-QA-01.4 — E2E Ritual Smoke Test (API layer, no DOM)
 *
 * Simulates the full actor daily ritual sequence:
 *   GET /me/today  →  GET /me/window  →  POST /me/checkin  →  GET /me/today (committed)
 *
 * Uses MSW's Node server to intercept fetch — identical handler logic
 * as the browser worker. No @testing-library required.
 *
 * Verifies:
 *   - ritual flow completes without crash
 *   - each step returns a valid, schema-conforming payload
 *   - duplicate submit is blocked server-side (sterile 400)
 *   - all status values are in the SSOT enum
 *   - no forbidden keys appear in any response
 */

import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';
import Ajv from 'ajv';
import apiContract from '../schema/apiContract.json';

const ajv = new Ajv({ strict: false });

function compile(name: keyof typeof apiContract.definitions) {
  // @ts-expect-error - intentional test mock
  return ajv.compile(apiContract.definitions[name]);
}

const validateWindow   = compile('WindowResponse');
const validateCheckin  = compile('CheckinResponse');
const validateToday    = compile('TodayResponse');
const validateError    = compile('StandardError');

const FORBIDDEN_KEYS = ['participants', 'headcount', 'project_avg', 'rank', 'scene_id'];
const VALID_STATUSES  = new Set(['OK', 'Watch', 'Focus']);

// ─── State simulation ────────────────────────────────────────────────────────
// Simulate server-side idempotency per window_id within one test run
const submitted = new Set<string>();

// ─── MSW Node Server ─────────────────────────────────────────────────────────
const server = setupServer(
  // GET /api/me/today — returns default before checkin, committed after
  http.get('/api/me/today', () => {
    if (submitted.has('win_smoke_test')) {
      return HttpResponse.json({
        status: 'Watch',
        window_id: 'win_smoke_test',
        scores: { sleep: 65, recovery: 65, strain: 10 },
        context_sentence: 'Server authoritative computation',
        drivers_top3: ['fatigue', 'soreness'],
        strain_source: 'SYSTEM',
      });
    }
    return HttpResponse.json({ status: 'OK', strain: 0 });
  }),

  // GET /api/me/window — always returns active window
  http.get('/api/me/window', () => {
    return HttpResponse.json({
      window_id: 'win_smoke_test',
      anchor_at: '2026-04-05T10:00:00+09:00',
      window_start_at: '2026-04-04T22:00:00+09:00',
      window_end_at: '2026-04-05T22:00:00+09:00',
      is_active: true,
    });
  }),

  // POST /api/me/checkin — idempotency enforced by window_id
  http.post('/api/me/checkin', async ({ request }) => {
    const body = await request.json() as unknown;
    const window_id = body?.window_id;
    if (submitted.has(window_id)) {
      return HttpResponse.json(
        { error_code: '400', message: 'Duplicate checkin for window_id', request_id: 'dup_stub' },
        { status: 400 }
      );
    }
    submitted.add(window_id);
    return HttpResponse.json({ success: true, window_id });
  }),
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => { server.close(); submitted.clear(); });

// ─── Helper ──────────────────────────────────────────────────────────────────
async function get(path: string) {
  const r = await fetch(path);
  const body = await r.json();
  return { status: r.status, body };
}

async function post(path: string, data: object) {
  const r = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  const body = await r.json();
  return { status: r.status, body };
}

function assertNoForbiddenKeys(obj: object, label: string) {
  for (const key of FORBIDDEN_KEYS) {
    expect(key in obj, `${label}: forbidden key "${key}" must be absent`).toBe(false);
  }
}

// ─── Step 1: Default today (not checked in) ──────────────────────────────────
describe('[T-QA-01.4] Step 1 — GET /me/today (default, not checked in)', () => {
  it('returns HTTP 200 with status:OK and no forbidden keys', async () => {
    const { status, body } = await get('/api/me/today');
    expect(status).toBe(200);
    assertNoForbiddenKeys(body, '/me/today default');
    expect(validateToday(body)).toBe(true);
  });

  it('status is in SSOT enum (OK / Watch / Focus)', async () => {
    const { body } = await get('/api/me/today');
    expect(VALID_STATUSES.has(body.status)).toBe(true);
  });
});

// ─── Step 2: Fetch active window ─────────────────────────────────────────────
describe('[T-QA-01.4] Step 2 — GET /me/window', () => {
  it('returns HTTP 200 with valid WindowResponse', async () => {
    const { status, body } = await get('/api/me/window');
    expect(status).toBe(200);
    assertNoForbiddenKeys(body, '/me/window');
    expect(validateWindow(body)).toBe(true);
  });

  it('window_id is a non-empty string', async () => {
    const { body } = await get('/api/me/window');
    expect(typeof body.window_id).toBe('string');
    expect(body.window_id.length).toBeGreaterThan(0);
  });

  it('is_active is true', async () => {
    const { body } = await get('/api/me/window');
    expect(body.is_active).toBe(true);
  });
});

// ─── Step 3: Submit checkin ────────────────────────────────────────────────────
describe('[T-QA-01.4] Step 3 — POST /me/checkin (first submit)', () => {
  it('returns HTTP 200 with valid CheckinResponse', async () => {
    const { status, body } = await post('/api/me/checkin', {
      window_id: 'win_smoke_test',
      sleep_quality: 50,
      sleep_duration_bucket: 'H5_6',
      fatigue: 25,
      soreness: 25,
      pain: 0,
      clarity: 100,
    });
    expect(status).toBe(200);
    assertNoForbiddenKeys(body, '/me/checkin');
    expect(validateCheckin(body)).toBe(true);
    expect(body.success).toBe(true);
  });
});

// ─── Step 4: Duplicate submit — sterile 400 ──────────────────────────────────
describe('[T-QA-01.4] Step 4 — POST /me/checkin duplicate (idempotency gate)', () => {
  it('returns HTTP 400 with sterile StandardError on duplicate window_id', async () => {
    // First submit (state is already submitted from Step 3 because submitted Set persists)
    // Submit again with the same window_id
    const { status, body } = await post('/api/me/checkin', {
      window_id: 'win_smoke_test',
      sleep_quality: 50,
      sleep_duration_bucket: 'H5_6',
      fatigue: 25,
      soreness: 25,
      pain: 0,
      clarity: 100,
    });
    expect(status).toBe(400);
    assertNoForbiddenKeys(body, '/me/checkin duplicate error');
    expect(validateError(body)).toBe(true);
    expect(body.error_code).toBe('400');
    expect(body.request_id).toBeDefined();
    // No stack trace
    expect('stack' in body).toBe(false);
  });
});

// ─── Step 5: Today — committed state post-checkin ────────────────────────────
describe('[T-QA-01.4] Step 5 — GET /me/today (committed state)', () => {
  it('returns committed TodayResponse with scores and status not OK', async () => {
    const { status, body } = await get('/api/me/today');
    expect(status).toBe(200);
    assertNoForbiddenKeys(body, '/me/today committed');
    expect(validateToday(body)).toBe(true);
    // Committed state has scores
    expect(body.scores).toBeDefined();
    expect(body.status).toBe('Watch');
  });

  it('status is in SSOT enum (committed)', async () => {
    const { body } = await get('/api/me/today');
    expect(VALID_STATUSES.has(body.status)).toBe(true);
  });

  it('transition: status changed from OK (default) to Watch (committed)', async () => {
    const { body } = await get('/api/me/today');
    // After checkin this is committed — must not be the bare default
    expect(body).not.toEqual({ status: 'OK', strain: 0 });
    expect(body.window_id).toBe('win_smoke_test');
  });
});

// ─── Step 6: Edge — empty optional fields ─────────────────────────────────────
describe('[T-QA-01.4] Step 6 — POST /me/checkin with no optional fields', () => {
  it('succeeds without function_limit, movement_avoidance, or tags', async () => {
    // Reset submission state for a different window_id
    const { status, body } = await post('/api/me/checkin', {
      window_id: 'win_edge_no_optionals',
      sleep_quality: 75,
      sleep_duration_bucket: 'GE_8',
      fatigue: 0,
      soreness: 0,
      pain: 0,
      clarity: 100,
    });
    expect(status).toBe(200);
    expect(validateCheckin(body)).toBe(true);
    expect(body.success).toBe(true);
  });
});
