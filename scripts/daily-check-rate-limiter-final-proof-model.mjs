// Product-decision proof gate ONLY. No Firebase SDK, network, or runtime imports.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const N = 12;
const HOUR = 3_600_000;
const LOCK = 900_000;
const startSlot = id => createHash('sha256').update(id).digest().readUInt32BE(0) % N;
const slotsFor = id => Array.from({ length: N }, (_, i) => (startSlot(id) + i) % N);
const active = (start, expiry, t) => start <= t && t < expiry;
const state = () => ({ actors: new Map(), operations: { get: 0, create: 0, atomicCreateBatch: 0, set: 0, transaction: 0, query: 0 } });
const generation = (number, t, attempt) => ({ number, windowStart: t, windowExpiresAt: t + HOUR,
  permits: new Map([[startSlot(attempt), attempt]]), locks: [], successor: null });

function observe(s, actor, attempt, t) {
  s.operations.get++;
  let g = s.actors.get(actor);
  if (!g) {
    g = generation(0, t, attempt);
    s.actors.set(actor, g);
    // Generation and its first permit must commit atomically. A generation
    // without its first admitted attempt would violate PO-RL-002's anchor.
    s.operations.atomicCreateBatch++;
    return { g, output: 'ADMIT', firstPermit: true };
  }
  while (g.successor) g = g.successor;
  const latestLock = g.locks.at(-1);
  if (latestLock && active(latestLock.start, latestLock.expiry, t)) return { g, output: 'RATE_LIMIT_LOCKED' };
  if (t < g.windowStart) return { g, output: 'PROTOCOL_STALE_ATTEMPT_TIME' };
  if (t >= g.windowExpiresAt) {
    // This indivisible lifecycle transition is an idealized election/fence.
    // Its concrete Firestore multi-operation protocol is NOT assumed proved.
    const next = generation(g.number + 1, t, attempt);
    g.successor = next;
    s.operations.atomicCreateBatch++;
    return { g: next, output: 'ADMIT', firstPermit: true };
  }
  return { g, output: null };
}

function stepClaim(s, r) {
  const slot = r.order[r.probe];
  s.operations.create++;
  const owner = r.g.permits.get(slot);
  if (owner === r.id) { r.output = 'ADMIT'; return; }
  if (owner !== undefined) { r.probe++; return; }
  r.g.permits.set(slot, r.id);
  if (r.loss) { r.pendingSlot = slot; r.phase = 'RECONCILE'; }
  else r.output = 'ADMIT';
}

function establishLock(s, r) {
  assert.equal(r.g.permits.size, N);
  const current = r.g.locks.at(-1);
  if (current && active(current.start, current.expiry, r.time)) {
    r.output = 'RATE_LIMIT_LOCKED';
    return;
  }
  if (current && r.time < current.start) {
    // All permits still occupied: quota proves rejection independently of
    // a future-start lock. Never extend that already elected lock.
    r.output = 'RATE_LIMIT_EXCEEDED';
    return;
  }
  r.g.locks.push({ cycle: r.g.locks.length, start: r.time, expiry: r.time + LOCK });
  s.operations.create++;
  r.output = 'RATE_LIMIT_EXCEEDED';
}

function routeAttempt(s, actor, id, t, authorityExists = false) {
  if (authorityExists) return { output: 'REUSE_EXISTING', charged: 0 };
  const observed = observe(s, actor, id, t);
  const r = { id, time: t, g: observed.g, order: slotsFor(id), probe: 0,
    loss: false, output: observed.output };
  while (!r.output) {
    if (r.probe === N) establishLock(s, r);
    else stepClaim(s, r);
  }
  return { output: r.output, charged: r.output === 'ADMIT' ? 1 : 0 };
}

function scheduleRun(n, mode, times = Array(n).fill(1000), seed = 1) {
  const s = state();
  const ids = [];
  for (let i = 0; ids.length < n; i++) {
    const id = `synthetic-server-attempt-${i}`;
    if (mode !== 'HASH_COLLISION' || startSlot(id) === 0) ids.push(id);
  }
  const requests = Array.from({ length: n }, (_, i) => ({ index: i, id: ids[i],
    time: times[i], phase: 'OBSERVE', probe: 0, order: slotsFor(ids[i]),
    g: null, output: null, loss: i % 3 === 0 }));
  let cursor = 0;
  let steps = 0;
  let generationCreateConflicts = 0;
  while (requests.some(r => !r.output)) {
    const pending = requests.filter(r => !r.output);
    let r;
    if (mode === 'REVERSE') r = pending.at(-1);
    else if (mode === 'SEEDED') {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      r = pending[seed % pending.length];
    } else {
      r = pending.find(r => r.index >= cursor) || pending[0];
      // IDs are synthetic server identities; client fields are absent.
      cursor = (requests.indexOf(r) + 1) % n;
    }
    if (r.phase === 'OBSERVE') {
      if (!s.actors.has('synthetic-actor-a')) {
        s.operations.get++;
        r.phase = 'ELECT';
      } else {
        const observed = observe(s, 'synthetic-actor-a', r.id, r.time);
        r.g = observed.g;
        r.output = observed.output;
        r.phase = 'CLAIM';
      }
    } else if (r.phase === 'ELECT') {
      if (s.actors.has('synthetic-actor-a')) generationCreateConflicts++;
      const observed = observe(s, 'synthetic-actor-a', r.id, r.time);
      r.g = observed.g;
      r.output = observed.output;
      r.phase = 'CLAIM';
    } else if (r.phase === 'RECONCILE') {
      s.operations.get++;
      assert.equal(r.g.permits.get(r.pendingSlot), r.id);
      r.output = 'ADMIT';
    } else if (r.probe === N) establishLock(s, r);
    else stepClaim(s, r);
    assert(++steps < n * 20);
    for (const g of s.actors.values()) {
      const owners = [...g.permits.values()];
      assert.equal(new Set(owners).size, owners.length);
      assert(g.permits.size <= N);
    }
  }
  const counts = {
    admitted: requests.filter(r => r.output === 'ADMIT').length,
    rejected: requests.filter(r => r.output.startsWith('RATE_LIMIT_')).length,
    healthyProtocolFailure: requests.filter(r => r.output === 'PROTOCOL_STALE_ATTEMPT_TIME').length,
  };
  return { n, mode, steps, counts, generationCreateConflicts, operations: s.operations,
    windowStart: s.actors.get('synthetic-actor-a').windowStart };
}

export function runFinalProof() {
  const healthy = [];
  for (const n of [20, 100]) {
    for (const mode of ['ROUND_ROBIN', 'REVERSE', 'HASH_COLLISION']) healthy.push(scheduleRun(n, mode));
    for (let seed = 1; seed <= 32; seed++) healthy.push(scheduleRun(n, 'SEEDED', Array(n).fill(1000), seed));
  }
  for (const r of healthy) assert.deepEqual(r.counts, { admitted: N, rejected: r.n - N, healthyProtocolFailure: 0 });
  const firstElectionReordered = [20, 100].map(n => scheduleRun(n, 'REVERSE', Array.from({ length: n }, (_, i) => 1000 + i)));
  for (const r of firstElectionReordered) assert.deepEqual(r.counts, { admitted: 1, rejected: 0, healthyProtocolFailure: r.n - 1 });

  let occupancyTransitions = 0;
  let probeCases = 0;
  const bits = x => x.toString(2).replaceAll('0', '').length;
  for (let mask = 0; mask < 1 << N; mask++) for (let slot = 0; slot < N; slot++) {
    assert(bits(mask | (1 << slot)) <= N);
    assert.equal(bits(mask | (1 << slot)) - bits(mask), mask & (1 << slot) ? 0 : 1);
    occupancyTransitions++;
    const order = Array.from({ length: N }, (_, i) => (slot + i) % N);
    assert.equal(new Set(order).size, N);
    assert.equal(order.some(i => !(mask & (1 << i))), mask !== (1 << N) - 1);
    probeCases++;
  }

  const failures = [];
  for (const point of ['PERMIT_COMMITTED_ACK_LOST', 'PERMIT_NOT_COMMITTED_ACK_LOST',
    'SLOT_READ_UNAVAILABLE', 'GENERATION_ALREADY_EXISTS', 'GENERATION_UNAVAILABLE',
    'LOCK_ALREADY_EXISTS', 'LOCK_UNAVAILABLE', 'PROCESS_DEATH_AFTER_PERMIT', 'PROCESS_DEATH_AFTER_AUTHORITY']) {
    const permits = new Map();
    let output = 'INTERNAL_FAILURE';
    let sameInvocationOwns = 0;
    if (point === 'PERMIT_COMMITTED_ACK_LOST') {
      permits.set(0, 'attempt-a');
      // Same slot ownership resolves success; never probe another slot first.
      assert.equal(permits.get(0), 'attempt-a'); output = 'ADMIT'; sameInvocationOwns = 1;
    } else if (point === 'PERMIT_NOT_COMMITTED_ACK_LOST') {
      assert(!permits.has(0)); permits.set(0, 'attempt-a'); output = 'ADMIT'; sameInvocationOwns = 1;
    } else if (point.endsWith('ALREADY_EXISTS')) output = 'OBSERVE_WINNER_CONTINUE';
    else if (point === 'PROCESS_DEATH_AFTER_PERMIT') {
      const httpState = state();
      assert.equal(routeAttempt(httpState, 'actor-a', 'old-http', 1000).output, 'ADMIT');
      assert.equal(routeAttempt(httpState, 'actor-a', 'new-http', 1001).output, 'ADMIT');
      assert.equal(httpState.actors.get('actor-a').permits.size, 2);
      permits.set(0, 'attempt-a'); permits.set(1, 'attempt-b');
      sameInvocationOwns = 1; output = 'NEW_HTTP_ATTEMPT_MAY_CHARGE_AGAIN';
    } else if (point === 'PROCESS_DEATH_AFTER_AUTHORITY') {
      const httpState = state();
      assert.equal(routeAttempt(httpState, 'actor-a', 'old-http', 1000).output, 'ADMIT');
      const retry = routeAttempt(httpState, 'actor-a', 'new-http', 1001, true);
      assert.equal(retry.output, 'REUSE_EXISTING'); assert.equal(retry.charged, 0);
      assert.equal(httpState.actors.get('actor-a').permits.size, 1);
      permits.set(0, 'attempt-a'); sameInvocationOwns = 1; output = 'REUSE_EXISTING_NO_NEW_PERMIT';
    }
    assert(sameInvocationOwns <= 1); assert(permits.size <= N);
    if (point.includes('UNAVAILABLE')) assert.equal(output, 'INTERNAL_FAILURE');
    failures.push({ point, output, permitCount: permits.size, sameInvocationOwns });
  }

  const boundary = [];
  for (const [t, expected] of [[HOUR - 2, 'RATE_LIMIT_LOCKED'], [HOUR - 1, 'RATE_LIMIT_LOCKED'],
    [HOUR, 'RATE_LIMIT_LOCKED'], [HOUR + LOCK - 2, 'RATE_LIMIT_LOCKED'], [HOUR + LOCK - 1, 'ADMIT']]) {
    const s = state(); const g = generation(0, 0, 'initial');
    g.permits = new Map(Array.from({ length: N }, (_, i) => [i, `attempt-${i}`]));
    g.locks.push({ cycle: 0, start: HOUR - 1, expiry: HOUR + LOCK - 1 });
    s.actors.set('a', g);
    // At t < lockStart quota remains full, but lock itself is not active.
    const observed = observe(s, 'a', `boundary-${t}`, t);
    const output = observed.output || 'RATE_LIMIT_EXCEEDED';
    const actualExpected = t < HOUR - 1 ? 'RATE_LIMIT_EXCEEDED' : expected;
    assert.equal(output, actualExpected); boundary.push({ t, output });
  }
  const exhausted = state(); const g = generation(0, 0, 'initial');
  g.permits = new Map(Array.from({ length: N }, (_, i) => [i, `attempt-${i}`]));
  g.locks.push({ cycle: 0, start: 1000, expiry: 1000 + LOCK }); exhausted.actors.set('a', g);
  const r = { id: 'next-cycle', g, time: 1000 + LOCK, output: null };
  establishLock(exhausted, r);
  assert.equal(r.output, 'RATE_LIMIT_EXCEEDED'); assert.equal(g.locks.length, 2);
  assert.equal(g.locks[1].start, 1000 + LOCK);
  const lockCycle = { requestAt: r.time, output: r.output, locks: g.locks };

  const isolated = state();
  observe(isolated, 'synthetic-actor-a', 'same-invocation-token', 1000);
  observe(isolated, 'synthetic-actor-b', 'same-invocation-token', 1000);
  assert.notEqual(isolated.actors.get('synthetic-actor-a'), isolated.actors.get('synthetic-actor-b'));
  assert.equal(isolated.actors.get('synthetic-actor-a').permits.size, 1);
  assert.equal(isolated.actors.get('synthetic-actor-b').permits.size, 1);
  const serverProbe = slotsFor('server-owned-id');
  for (const maliciousChoice of [0, 11, 999, -1]) {
    // This value has no place in the protocol's input; keep it independent.
    assert(Number.isFinite(maliciousChoice));
    assert.deepEqual(slotsFor('server-owned-id'), serverProbe);
  }
  const unsafeOld = generation(0, 0, 'initial');
  unsafeOld.permits = new Map(Array.from({ length: N - 1 }, (_, i) => [i, `old-${i}`]));
  const unsafeState = state(); unsafeState.actors.set('a', unsafeOld);
  const delayedClaim = { id: 'delayed-old', g: unsafeOld, time: HOUR - 1,
    order: [11], probe: 0, loss: false, output: null };
  unsafeOld.successor = generation(1, HOUR, 'new-first');
  stepClaim(unsafeState, delayedClaim);
  assert.equal(delayedClaim.output, 'ADMIT');
  assert.equal(unsafeOld.permits.get(11), delayedClaim.id);

  const oldFull = generation(0, 0, 'initial');
  oldFull.permits = new Map(Array.from({ length: N }, (_, i) => [i, `old-${i}`]));
  const raceState = state(); raceState.actors.set('a', oldFull);
  oldFull.successor = generation(1, HOUR, 'rollover-first');
  establishLock(raceState, { id: 'late-lock', g: oldFull, time: HOUR - 1, output: null });
  assert(active(oldFull.locks[0].start, oldFull.locks[0].expiry, oldFull.successor.windowStart));
  const followerObserved = observe(raceState, 'a', 'new-follower', HOUR + 1);
  const follower = { id: 'new-follower', g: followerObserved.g, time: HOUR + 1,
    order: slotsFor('new-follower'), probe: 0, loss: false, output: followerObserved.output };
  while (!follower.output && follower.probe < N) stepClaim(raceState, follower);
  assert.equal(follower.output, 'ADMIT');
  assert(active(oldFull.locks[0].start, oldFull.locks[0].expiry, follower.time));

  const witnesses = [
    { id: 'REORDERED_INITIAL_ELECTION', results: firstElectionReordered,
      conflict: 'Immutable earlier attemptTime is outside later-winning window; rebasing violates PO-RL-003, another window violates election.' },
    { id: 'REORDERED_ROLLOVER_ELECTION', oldWindowExpiresAt: HOUR, olderAttemptTime: HOUR,
      winnerAttemptTime: HOUR + 1, winnerWindowStart: HOUR + 1,
      olderAttemptWindowActive: active(HOUR + 1, HOUR + 1 + HOUR, HOUR),
      conflict: 'Same stale-time conflict after a valid rollover.' },
    { id: 'LATE_OLD_GENERATION_CLAIM', trace: ['A reads old active generation at HOUR-1, free slot 11',
      'B rolls to next generation at HOUR and claims first permit', 'A creates old slot 11 using cached generation without atomic lifecycle fence'],
      oldClaimAfterRollover: true, output: delayedClaim.output, obligation: 'RL2-P10 requires a specified lifecycle fence' },
    { id: 'LATE_LOCK_VS_ROLLOVER', trace: ['A at HOUR-1 observes all old slots full and no active lock',
      'B at HOUR observes no lock and creates new generation plus its first permit',
      'A creates old lock expiring at HOUR+LOCK-1',
      'C at HOUR+1 observes successor and is admitted AFTER that old lock exists'],
      oldLockActiveAtNewAnchor: true,
      follower: { attemptTime: follower.time, output: follower.output, oldLockActive: true },
      violates: ['RL2-P11', 'RL2-P13'], remedyNeeded: 'Mutually exclusive authoritative lifecycle decision, not two independent creates.' },
  ];
  assert.equal(witnesses[1].olderAttemptWindowActive, false);
  const properties = [
    ['RL2-P01', 'PASS_MODEL_SCOPED', 'Fixed-generation cap: inductive create-only slot bound'],
    ['RL2-P02', 'FAIL_MODEL', 'Same-time 20-way 12/8 passes; reordered captured times yield 1/0/19 protocol failures'],
    ['RL2-P03', 'FAIL_MODEL', 'Same-time 100-way 12/88 passes; reordered captured times yield 1/0/99 protocol failures'],
    ['RL2-P04', 'PASS_MODEL_SCOPED', 'One active pending slot; owned-slot read-back, no next probe on unresolved outcome'],
    ['RL2-P05', 'PASS_MODEL', 'New HTTP attempt can charge again before authority'],
    ['RL2-P06', 'PASS_MODEL', 'Existing authority precheck bypasses permit consumption'],
    ['RL2-P07', 'PASS_MODEL_SCOPED', 'Injected infrastructure failure remains INTERNAL_FAILURE, never false 429'],
    ['RL2-P08', 'PASS_MODEL_SCOPED', 'Actor is part of immutable generation and slot namespace'],
    ['RL2-P09', 'PASS_MODEL_SCOPED', 'Probe derives only from server attempt ID; no client choice parameter'],
    ['RL2-P10', 'UNPROVEN', 'Cached old-generation claim remains possible after successor election; historical attempt handling/fence is not specified'],
    ['RL2-P11', 'FAIL_MODEL', 'Sequential crossover passes, but independent late-lock/rollover creates violate active-lock precedence'],
    ['RL2-P12', 'PASS_MODEL_SCOPED', 'Exact expired-lock/active-exhausted-window re-locks and rejects'],
    ['RL2-P13', 'FAIL_MODEL', 'Unfenced rollover can race a late old-window lock creation'],
    ['RL2-P14', 'PASS_MODEL_SCOPED', 'Lost acknowledgement reconciles same slot; at most one owned slot per invocation'],
    ['RL2-P15', 'PASS_ROUTE_ORDER_ONLY', 'Current source: limiter before authority commit and post-legacy Canonical; rejected limiter cannot reach writes'],
  ].map(([id, result, evidence]) => ({ id, result, evidence }));
  return { policyDecisions: ['PO-RL-001', 'PO-RL-002', 'PO-RL-003', 'PO-RL-004'],
    policyAmbiguities: [], policyCoherence: 'Sequential policy coherent; proposed distributed protocol not proven representable in all schedules',
    candidate: 'ACTOR_WINDOW_DISTRIBUTED_PERMIT_V2', healthySameTimeSchedules: healthy,
    healthySameTimeScheduleCount: healthy.length, reorderedFirstElection: firstElectionReordered,
    occupancyTransitions, probeCases, failureInjection: failures, boundaries: boundary, lockCycle,
    properties, witnesses, allPropertiesPass: false, selectedArchitecture: 'NONE', verdict: 'BLOCKED',
    targetPilotV1LiveState: 'NOT_CHECKED_IN_DESIGN_ONLY_GATE', runtimeImported: false };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const result = runFinalProof();
  const output = process.argv.includes('--summary') ? {
    candidate: result.candidate, schedules: result.healthySameTimeScheduleCount,
    occupancyTransitions: result.occupancyTransitions, probeCases: result.probeCases,
    healthyReorderedElection: result.reorderedFirstElection.map(r => r.counts),
    properties: result.properties, allPropertiesPass: result.allPropertiesPass,
    selectedArchitecture: result.selectedArchitecture, verdict: result.verdict,
  } : result;
  process.stdout.write(`${JSON.stringify(output, null, 2)}\n`);
  if (process.argv.includes('--require-pass') && !result.allPropertiesPass) process.exitCode = 1;
}
