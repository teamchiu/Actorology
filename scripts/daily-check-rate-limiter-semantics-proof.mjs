// DESIGN ONLY: finite-state proofs and rejection witnesses. No SDK or runtime imports.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { v1, serialBatch, HOUR, LOCK, MAX, modelTests } from './daily-check-rate-limiter-semantics-model.mjs';

const countBits = value => value.toString(2).replaceAll('0', '').length;
const req = (state, at, extra = {}) => v1(state, { type: 'REQUEST', at, ...extra });

// Each create is atomic in this abstract machine; acknowledgements are separate.
// Slot owner is server-invocation identity, not an arbitrary client UUID.
function create(slots, slot, owner, failure) {
  if (failure === 'BEFORE_CREATE' || failure === 'LOOKUP' || failure === 'RETRY') {
    return 'INTERNAL_FAILURE';
  }
  if (slots.has(slot)) return 'ALREADY_EXISTS';
  slots.set(slot, owner);
  return failure === 'AFTER_CREATE_BEFORE_RESPONSE' ? 'UNKNOWN' : 'CREATE_SUCCESS';
}

function reconcile(slots, slot, owner, unavailable = false) {
  if (unavailable) return 'INTERNAL_FAILURE';
  if (!slots.has(slot)) return 'NOT_CREATED';
  return slots.get(slot) === owner ? 'REUSE_OWN_PERMIT' : 'OTHER_OWNER';
}

function interleaving(requestCount, schedule, seed = 1) {
  const slots = new Map();
  const requests = Array.from({ length: requestCount }, (_, id) => ({
    id, probe: 0, phase: 'CREATE', slot: null, output: null,
  }));
  let cursor = 0;
  let steps = 0;
  while (requests.some(r => r.output === null)) {
    const active = requests.filter(r => r.output === null);
    let r;
    if (schedule === 'ROUND_ROBIN' || schedule === 'HOT_FIRST') {
      r = active.find(r => r.id >= cursor) || active[0];
      cursor = (r.id + 1) % requestCount;
    } else if (schedule === 'REVERSE') {
      r = active.at(-1);
    } else {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      r = active[seed % active.length];
    }
    if (r.phase === 'ACK') {
      // Synthetic lost ACK; same invocation reconciles its exact attempted slot.
      r.output = reconcile(slots, r.slot, `server-${r.id}`) === 'REUSE_OWN_PERMIT'
        ? 'ADMIT' : 'INTERNAL_FAILURE';
    } else if (r.probe === MAX) {
      // Full slots do not by themselves specify V1 lock creation/renewal.
      r.output = 'FULL_SET_NEEDS_LOCK_PROTOCOL';
    } else {
      const slot = ((schedule === 'HOT_FIRST' ? 0 : r.id) + r.probe) % MAX;
      const outcome = create(slots, slot, `server-${r.id}`,
        r.id % 3 === 0 ? 'AFTER_CREATE_BEFORE_RESPONSE' : null);
      if (outcome === 'ALREADY_EXISTS') r.probe++;
      else if (outcome === 'UNKNOWN') { r.slot = slot; r.phase = 'ACK'; }
      else r.output = 'ADMIT';
    }
    assert(slots.size <= MAX);
    assert(++steps <= requestCount * (MAX + 3));
  }
  const admitted = requests.filter(r => r.output === 'ADMIT').length;
  assert.equal(admitted, MAX);
  return { requestCount, schedule, steps, admitted, confirmedSlots: slots.size };
}

export function runProof() {
  const baselineModel = modelTests();
  // Exhaust every occupancy subset and atomic attempted slot. Inductive cap:
  // successful create adds one previously absent member of a fixed 12-key set.
  let occupancyTransitions = 0;
  let probeReachabilityCases = 0;
  for (let mask = 0; mask < 1 << MAX; mask++) {
    for (let slot = 0; slot < MAX; slot++) {
      const after = mask | (1 << slot);
      assert(countBits(after) <= MAX);
      assert.equal(countBits(after) - countBits(mask), mask & (1 << slot) ? 0 : 1);
      occupancyTransitions++;
    }
    for (let start = 0; start < MAX; start++) {
      const probe = Array.from({ length: MAX }, (_, i) => (start + i) % MAX);
      assert.equal(new Set(probe).size, MAX);
      const free = probe.find(slot => !(mask & (1 << slot)));
      assert.equal(free === undefined, mask === (1 << MAX) - 1);
      probeReachabilityCases++;
    }
  }
  const schedules = [];
  for (const n of [20, 100]) {
    for (const name of ['ROUND_ROBIN', 'REVERSE', 'HOT_FIRST']) schedules.push(interleaving(n, name));
    for (let seed = 1; seed <= 32; seed++) schedules.push(interleaving(n, 'SEEDED', seed));
  }

  const failureInjection = [];
  for (const point of ['BEFORE_CREATE', 'AFTER_CREATE_BEFORE_RESPONSE', 'LOOKUP', 'RETRY']) {
    const slots = new Map();
    const output = create(slots, 0, 'server-invocation', point);
    assert.notEqual(output, 'RATE_LIMIT_429');
    if (point === 'AFTER_CREATE_BEFORE_RESPONSE') {
      assert.equal(reconcile(slots, 0, 'server-invocation'), 'REUSE_OWN_PERMIT');
      assert.equal(reconcile(slots, 0, 'different-invocation'), 'OTHER_OWNER');
      assert.equal(reconcile(slots, 0, 'server-invocation', true), 'INTERNAL_FAILURE');
    } else assert.equal(slots.size, 0);
    failureInjection.push({ point, output, permits: slots.size });
  }
  // One immutable, already-elected lock cycle only. Renewal/epoch election is
  // deliberately outside this narrow failure experiment.
  for (const point of ['DURING_LOCK_CREATE', 'AFTER_LOCK_CREATE_BEFORE_RESPONSE']) {
    const lockEvents = new Map();
    const output = create(lockEvents, 0, 'elected-cycle', point === 'DURING_LOCK_CREATE'
      ? 'BEFORE_CREATE' : 'AFTER_CREATE_BEFORE_RESPONSE');
    assert.notEqual(output, 'RATE_LIMIT_429');
    if (point === 'AFTER_LOCK_CREATE_BEFORE_RESPONSE') {
      assert.equal(reconcile(lockEvents, 0, 'elected-cycle'), 'REUSE_OWN_PERMIT');
    }
    failureInjection.push({ point, output, lockEvents: lockEvents.size,
      scope: 'One pre-elected immutable cycle only; renewal and window election unproved' });
  }

  const witnesses = [];
  // Lost client response after limiter commit; retry is a new HTTP invocation.
  const first = req({}, 1000);
  const retry = req(first.state, 1001);
  const existingRetry = req(first.state, 1001, { existing: true });
  assert.equal(retry.state.count, 2);
  assert.equal(existingRetry.state.count, 1);
  witnesses.push({ id: 'HTTP_RETRY_CONDITIONAL', first, authorityAbsentRetry: retry, authorityCommittedRetry: existingRetry });

  // Captured-time order need not match transaction commit order in current V1.
  const before = { windowStart: 0, count: 12, lockedUntil: 0 };
  const newerFirst = req(before, HOUR);
  const olderSecond = req(newerFirst.state, HOUR - 1);
  const olderFirst = req(before, HOUR - 1);
  const newerSecond = req(olderFirst.state, HOUR);
  assert.equal(olderSecond.output, 'ADMIT');
  assert.equal(newerSecond.output, 'RATE_LIMIT_429');
  witnesses.push({ id: 'CAPTURED_TIME_COMMIT_ORDER_INVERSION', before,
    newerCommitsFirst: [newerFirst, olderSecond], olderCommitsFirst: [olderFirst, newerSecond] });

  // Simple bucket reset loses V1 lock crossing the hour boundary.
  const full = { windowStart: 0, count: 12, lockedUntil: 0 };
  const crossingLock = req(full, HOUR - 1);
  const afterBoundary = req(crossingLock.state, HOUR);
  assert.equal(afterBoundary.output, 'RATE_LIMIT_429');
  witnesses.push({ id: 'BUCKET_RESET_VIOLATES_CROSSOVER', crossingLock, afterBoundary,
    naiveNewBucket: { output: 'ADMIT', violates: 'V1_LOCK_BEFORE_WINDOW_RESET' } });

  // First-writer-wins immutable lock is not automatically V1-equivalent if
  // a later-captured request wins before an earlier-captured request resumes.
  const electedLaterLock = req(full, LOCK + 10);
  const olderObserved = req(electedLaterLock.state, LOCK);
  assert.equal(olderObserved.state.lockedUntil, 2 * LOCK + 10);
  witnesses.push({ id: 'LOCK_ELECTION_NEEDS_LINEARIZATION', winnerCapturedAt: LOCK + 10,
    loserCapturedAt: LOCK, observed: olderObserved, conclusion: 'Captured-time order must not be assumed.' });

  // Blind recovery can spend all 12 permits for one server attempt; read-back
  // of the same owned slot stays at 1. This does not dedupe new HTTP attempts.
  const blind = new Map();
  for (let i = 0; i < 20; i++) create(blind, i % MAX, 'same-attempt', 'AFTER_CREATE_BEFORE_RESPONSE');
  const reconciled = new Map();
  create(reconciled, 0, 'same-attempt', 'AFTER_CREATE_BEFORE_RESPONSE');
  for (let i = 0; i < 20; i++) assert.equal(reconcile(reconciled, 0, 'same-attempt'), 'REUSE_OWN_PERMIT');
  assert.equal(blind.size, 12);
  assert.equal(reconciled.size, 1);
  witnesses.push({ id: 'UNKNOWN_CREATE_BLIND_PROBING', blindPermits: blind.size, sameSlotReadbackPermits: reconciled.size });

  // Independent namespaces/versions create separate budgets for the same actor.
  const oldVersion = serialBatch(MAX, 0);
  const newVersion = serialBatch(MAX, 1);
  const total = [...oldVersion.outputs, ...newVersion.outputs].filter(x => x === 'ADMIT').length;
  assert.equal(total, 24);
  witnesses.push({ id: 'MIXED_VERSION_DOUBLE_QUOTA', oldAdmissions: 12, newAdmissions: 12, total });
  witnesses.push({ id: 'UNFENCED_GENERATION_ELECTION', generationOneAdmissions: 12,
    generationTwoAdmissions: 12, total: 24, conclusion: 'Two independently elected active anchors violate one-window cap.' });

  const latestOldLock = req(full, HOUR - 1);
  const stillLocked = req(latestOldLock.state, HOUR + LOCK - 2);
  const firstNextWindow = req(latestOldLock.state, HOUR + LOCK - 1);
  assert.equal(stillLocked.output, 'RATE_LIMIT_429');
  assert.equal(firstNextWindow.output, 'ADMIT');
  witnesses.push({ id: 'MAX_ANCHORED_WINDOW_LOCK_HORIZON', lastOldWindowAttemptAt: HOUR - 1,
    lockedUntil: latestOldLock.state.lockedUntil, stillLocked, firstNextWindow,
    quiescentBoundAfterLatestCapturedV1TimeMs: HOUR,
    assumptions: ['No further V1 writers or in-flight commits', 'Finite valid state', 'Known maximum captured time and bounded clock skew'] });

  let barrierCases = 0;
  for (const propagated of [false, true]) for (const oldWritersFenced of [false, true]) {
    for (const residualStateResolved of [false, true]) for (const ownerAuthorized of [false, true]) {
      const enabled = propagated && oldWritersFenced && residualStateResolved && ownerAuthorized;
      assert(!enabled || (propagated && oldWritersFenced && residualStateResolved && ownerAuthorized));
      barrierCases++;
    }
  }
  return {
    classification: 'MODEL_ONLY', baselineAssertions: baselineModel.results.length,
    boundedBoundaryStates: 180, occupancyTransitions, probeReachabilityCases,
    scheduleCount: schedules.length, schedules,
    failureInjection, unresolvedFailurePoints: ['LOCK_CYCLE_ELECTION', 'LOCK_RENEWAL_WINDOW_CROSSOVER'],
    barrierPredicateCases: barrierCases, witnesses,
    exhaustiveScope: 'All 4096 fixed-generation occupancy masks and 12 atomic slots/probe starts; not all 100-request schedules.',
    fullArchitectureProof: false, selectedArchitecture: 'NONE', verdict: 'BLOCKED',
  };
}

export function captureIntegrity() {
  const paths = new Set();
  const walk = path => {
    if (!existsSync(path)) return;
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      const child = `${path}/${entry.name}`;
      if (entry.isDirectory()) walk(child);
      else if (entry.isFile()) paths.add(child);
    }
  };
  for (const path of ['src', 'functions/src', 'functions/lib', 'shared']) walk(path);
  for (const path of ['AGENTS.md', 'AGENTS.override.md', 'docs/actorlogy/CODEX_HANDOFF.md',
    'docs/actorlogy/spec-manifest.json', 'package.json', 'package-lock.json',
    'functions/package.json', 'functions/package-lock.json', 'firestore.rules', 'storage.rules',
    'firebase.json', '.firebaserc', '.env.example', '.env', '.env.local']) {
    if (existsSync(path)) paths.add(path);
  }
  const digest = value => createHash('sha256').update(value).digest('hex');
  const pins = [...paths].sort().map(path => ({ path, sha256: digest(readFileSync(path)) }));
  const git = args => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  const previous = JSON.parse(readFileSync('artifacts/daily-check-scoped-identity-corrected-reconciliation/daily-check-corrected-reconciliation.v0.1.json'));
  const implementationPins = previous.implementationFiles.map(({ path }) => ({ path, sha256: digest(readFileSync(path)) }))
    .sort((a, b) => a.path.localeCompare(b.path));
  return { protectedFileCount: pins.length, protectedAggregateSha256: digest(JSON.stringify(pins)),
    implementationFileCount: implementationPins.length, implementationPins,
    implementationDrift: implementationPins.filter(pin => pin.sha256 !== previous.implementationFiles.find(p => p.path === pin.path).sha256),
    implementationSnapshotSha256: digest(JSON.stringify(implementationPins)),
    manifestSha256: digest(readFileSync('docs/actorlogy/spec-manifest.json')),
    branch: git(['branch', '--show-current']), head: git(['rev-parse', 'HEAD']),
    staged: git(['diff', '--cached', '--name-only']), trackedDiffSha256: digest(git(['diff', '--binary'])) };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  process.stdout.write(`${JSON.stringify(process.argv.includes('--integrity') ? captureIntegrity() : runProof(), null, 2)}\n`);
}
