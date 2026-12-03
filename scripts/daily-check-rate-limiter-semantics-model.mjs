// Design-only synthetic model. Never import this file from application runtime.
import assert from 'node:assert/strict';

export const HOUR = 3_600_000;
export const LOCK = 900_000;
export const MAX = 12;

export function v1(state, event) {
  const s = structuredClone(state);
  if (event.type === 'HTTP_RESPONSE_LOST') return { state: s, output: null };
  if (event.type === 'WINDOW_EXPIRES' || event.type === 'LOCK_EXPIRES') {
    // V1 stores timestamps. Expiry events do not write; the next REQUEST evaluates them.
    return { state: s, output: null };
  }
  if (event.type === 'REQUEST_AFTER_EXISTING_DAILY_CHECK' || event.existing === true) {
    return { state: s, output: 'REUSE_EXISTING' };
  }
  if (event.type !== 'REQUEST' && event.type !== 'RETRY_SAME_REQUEST') {
    throw new Error(`Unsupported atomic event ${event.type}`);
  }
  if (event.failure) return { state: s, output: 'INTERNAL_FAILURE' };
  const now = event.at; // captured server Date.now(), not commit timestamp
  assert(Number.isFinite(now));
  const start = Number.isFinite(s.windowStart) ? s.windowStart : now;
  const count = Number.isFinite(s.count) ? s.count : 0;
  const lockedUntil = Number.isFinite(s.lockedUntil) ? s.lockedUntil : 0;
  if (lockedUntil > now) return { state: s, output: 'RATE_LIMIT_429' };
  const expired = now - start >= HOUR;
  s.windowStart = expired ? now : start;
  s.count = expired ? 1 : count + 1;
  s.lockedUntil = s.count > MAX ? now + LOCK : 0;
  return { state: s, output: s.count > MAX ? 'RATE_LIMIT_429' : 'ADMIT' };
}

export function serialBatch(count, at, initial = {}) {
  let state = initial;
  const outputs = [];
  for (let i = 0; i < count; i++) {
    const result = v1(state, { type: 'REQUEST', at });
    state = result.state;
    outputs.push(result.output);
  }
  return { state, outputs };
}

// Conditional V2 single-generation abstraction, not a Firestore implementation.
// `claims` is an atomic create-only set keyed by actor, anchored generation and slot.
export function claimSlot(claims, actor, generation, slot, failure = null) {
  if (failure) return { output: 'INTERNAL_FAILURE', claims };
  assert(slot >= 0 && slot < MAX);
  const key = `${actor}|${generation}|${slot}`;
  if (claims.has(key)) return { output: 'ALREADY_EXISTS', claims };
  const next = new Set(claims);
  next.add(key);
  return { output: 'CREATE_SUCCESS', claims: next };
}

export function modelTests() {
  const results = [];
  const pass = (property, claim, detail) => { assert(claim, detail); results.push({ property, result: 'PASS_MODEL_ONLY', detail }); };
  let boundedCases = 0;
  // Exhaust a finite, explicit grid around both boundaries. This is not an
  // exhaustive proof over unbounded timestamps or distributed storage states.
  for (const count of Array.from({ length: 15 }, (_, i) => i)) {
    for (const lockedUntil of [0, 1000 + LOCK]) {
      for (const at of [1000 + LOCK - 1, 1000 + LOCK, 1000 + LOCK + 1, 1000 + HOUR - 1, 1000 + HOUR, 1000 + HOUR + 1]) {
        const before = { windowStart: 1000, count, lockedUntil };
        const { state: after, output } = v1(before, { type: 'REQUEST', at });
        assert(['ADMIT', 'RATE_LIMIT_429'].includes(output));
        if (lockedUntil > at) assert.deepEqual(after, before);
        if (output === 'ADMIT') assert(after.count <= MAX);
        if (lockedUntil <= at && at >= 1000 + HOUR) assert.equal(after.count, 1);
        boundedCases++;
      }
    }
  }
  pass('BOUNDED_BOUNDARY_GRID', boundedCases === 180, `${boundedCases} serialized count/lock/time states`);
  for (const n of [1, 11, 12, 13, 14, 20, 100]) {
    const { state, outputs } = serialBatch(n, 1000);
    pass(`V1_${n}`, outputs.filter(x => x === 'ADMIT').length === Math.min(n, MAX), `n=${n} admitted=${outputs.filter(x => x === 'ADMIT').length}`);
    if (n >= 13) pass(`V1_LOCK_${n}`, state.count === 13 && state.lockedUntil === 1000 + LOCK, `n=${n} lock starts on 13th`);
  }
  let s = serialBatch(13, 1000).state;
  for (const [at, output, count] of [[1000 + LOCK - 1, 'RATE_LIMIT_429', 13], [1000 + LOCK, 'RATE_LIMIT_429', 14]]) {
    const r = v1(s, { type: 'REQUEST', at });
    pass(`LOCK_${at}`, r.output === output && r.state.count === count, `at=${at} output=${output} count=${count}`);
    s = r.state;
  }
  const cross = serialBatch(13, 1000).state;
  const afterHourUnderLock = v1({ ...cross, lockedUntil: 1000 + HOUR + 1 }, { type: 'REQUEST', at: 1000 + HOUR });
  pass('WINDOW_EXPIRED_LOCK_ACTIVE', afterHourUnderLock.output === 'RATE_LIMIT_429' && afterHourUnderLock.state.count === 13, 'lock precedes window reset');
  const atHour = v1({ ...cross, lockedUntil: 0 }, { type: 'REQUEST', at: 1000 + HOUR });
  pass('WINDOW_EXPIRED_LOCK_EXPIRED', atHour.output === 'ADMIT' && atHour.state.count === 1, 'exact boundary resets');
  const beforeHour = v1({ windowStart: 1000, count: 11, lockedUntil: 0 }, { type: 'REQUEST', at: 1000 + HOUR - 1 });
  pass('WINDOW_BEFORE_EXACT_EXPIRY', beforeHour.output === 'ADMIT' && beforeHour.state.count === 12, 'one millisecond before expiry retains window');
  const afterHour = v1({ windowStart: 1000, count: 12, lockedUntil: 0 }, { type: 'REQUEST', at: 1000 + HOUR + 1 });
  pass('WINDOW_AFTER_EXACT_EXPIRY', afterHour.output === 'ADMIT' && afterHour.state.count === 1, 'one millisecond after expiry resets window');
  const afterLock = v1({ ...cross, lockedUntil: 1000 + LOCK }, { type: 'REQUEST', at: 1000 + LOCK + 1 });
  pass('LOCK_AFTER_EXACT_EXPIRY', afterLock.output === 'RATE_LIMIT_429' && afterLock.state.count === 14, 'unlocked exhausted window relocks');
  const lost = v1({ windowStart: 1000, count: 1, lockedUntil: 0 }, { type: 'HTTP_RESPONSE_LOST' });
  pass('LOST_RESPONSE_NO_SERVER_MUTATION', lost.output === null && lost.state.count === 1, 'transport loss does not undo prior limiter commit');
  const failed = v1({ windowStart: 1000, count: 1, lockedUntil: 0 }, { type: 'REQUEST', at: 2000, failure: 'UNAVAILABLE' });
  pass('V1_FAILURE_NOT_429', failed.output === 'INTERNAL_FAILURE' && failed.state.count === 1, 'confirmed precommit failure does not charge');
  const existing = v1(cross, { type: 'RETRY_SAME_REQUEST', at: 2000, existing: true });
  pass('AUTHORITY_RETRY', existing.output === 'REUSE_EXISTING' && existing.state.count === cross.count, 'existing record bypasses limiter');
  const charged = v1({ windowStart: 1000, count: 1, lockedUntil: 0 }, { type: 'RETRY_SAME_REQUEST', at: 2000 });
  pass('NO_AUTHORITY_RETRY', charged.output === 'ADMIT' && charged.state.count === 2, 'permit charged again');
  for (const n of [20, 100]) {
    // Exhaust all 12 slot claims through create-only conflicts under adversarial
    // request ordering. This proves only a fixed generation cap, not V1 equivalence.
    let claims = new Set();
    let acquired = 0;
    for (let i = n - 1; i >= 0; i--) {
      for (let slot = i % MAX, probes = 0; probes < MAX; probes++, slot = (slot + 1) % MAX) {
        const r = claimSlot(claims, 'actor-a', 'generation-1', slot);
        if (r.output === 'CREATE_SUCCESS') { claims = r.claims; acquired++; break; }
      }
    }
    pass(`SLOT_FIXED_GENERATION_${n}`, acquired === MAX, `${n} contenders, exactly ${acquired} create-only claims`);
  }
  const a = claimSlot(new Set(), 'actor-a', 'g', 0);
  const b = claimSlot(a.claims, 'actor-b', 'g', 0);
  pass('ACTOR_ISOLATION', b.output === 'CREATE_SUCCESS' && b.claims.size === 2, 'actor is part of slot identity');
  const unavailable = claimSlot(a.claims, 'actor-a', 'g', 1, 'UNAVAILABLE');
  pass('FAILURE_NOT_429', unavailable.output === 'INTERNAL_FAILURE', 'infrastructure error does not imply quota exhaustion');
  // Intentionally unresolved properties are evidence, never converted to PASS.
  const unresolved = [
    ['P4', 'distributed lock/window linearization not specified'],
    ['P6', 'V1 retry semantic is conditional on authority commit'],
    ['P7', 'same-invocation recovery needs exact-slot ownership; cross-HTTP deduplication needs a separate policy decision'],
    ['P9', 'anchored generation rollover protocol unproved'],
    ['P10', 'lock creation and expiry races unproved'],
    ['P11', 'residual V1 state and V2 concurrent quota unproved'],
    ['P12', 'deployment propagation barrier not implemented or proved'],
  ].map(([property, detail]) => ({ property, result: 'UNPROVEN', detail }));
  return { results, unresolved, candidateSelected: false };
}

if (process.argv[1] && import.meta.url === new URL(`file:///${process.argv[1].replaceAll('\\', '/')}`).href) {
  process.stdout.write(`${JSON.stringify(modelTests(), null, 2)}\n`);
}
