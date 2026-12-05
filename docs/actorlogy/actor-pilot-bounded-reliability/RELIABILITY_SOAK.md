# Actor Pilot — bounded reliability soak

Date: 2026-10-01. Authority: Product Owner attachment `95b5736f-4323-4260-8220-9e2bd5ba285d`.

## Decision: BLOCKED, immediate-stop rule applied

The second fresh 20-way identity reproduced **1 HTTP 200 + 19 HTTP 500**, with zero client timeouts. No further soak, 100-way, controls or regressions were executed. The in-flight batch was allowed to finish so its Firestore postconditions could be captured before teardown; the remaining 28 soak runs were not started. No correction was made.

| Run | Requests | HTTP 200 | HTTP 500 | Timeout | Unexpected 4xx | Transport failure | Authority | Candidate | Candidate-only | Authority first | Maximum client latency ms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---:|
| 20-way-1 | 20 | 20 | 0 | 0 | 0 | 0 | 1 | 1 | 0 | true | 12700 |
| 20-way-2 | 20 | 1 | 19 | 0 | 0 | 0 | 1 | 1 | 0 | true | 21605 |
| Total | 40 | 21 | 19 | 0 | 0 | 0 | — | — | 0 | true | 21605 |

Original single-Morning/reuse warm-up also passed: two HTTP 200, one authoritative record and one candidate; excluded from the 40 soak requests. Its intentionally exhausted limiter sentinel was unchanged. Soak identities had no limiter document.

Planned envelope: 30 × 20 = 600, then 3 × 100 = 300, total 900. Actual: 40 concurrency requests, one clean run and one failed run. This is not a completed-envelope PASS.

## First internal exception

- Request ID: `6ff1a327-69c3-43d9-9726-644a0e19d578`.
- `error.name`: `Error`.
- `error.code` / gRPC code: `10` (`ABORTED`).
- Safe message: `Transaction lock timeout`.
- Cause name/code: not supplied (`null` in safe capture).
- Last identifiable application operation: `AUTHORITATIVE_TRANSACTION`.
- Source boundary: `functions/src/routes/me.ts:247`, awaited Daily Check `runTransaction`, before the post-authority Canonical invocation at line 271.
- Top SDK stack frame: `@grpc/grpc-js/build/src/call.js:32:19`, `callErrorFromStatus`; downstream frames include `@google-cloud/firestore/build/src/v1/firestore_client.js:242:33` and `google-gax/build/src/normalCalls/timeout.js:44:16`.
- Matched ordinary server error log: same request ID, `POST /me/daily-check`, status 500, error code `500`, public message `INTERNAL_SERVER_ERROR`.
- All 19 captured errors had code 10, the same safe message and authoritative-transaction operation. Capture was first-error-per-Functions-worker, so 19 worker-local first-error captures are present; there was no verbose stage logging.

The actual new failure origin is an authoritative Firestore transaction rejection surfaced through the generic HTTP error handler, not a proven limiter, Canonical or response-serialization defect. It is not ALREADY_EXISTS evidence. Do not call it an infrastructure flake or excuse it as machine saturation. Exact lock ownership, individual SDK retry count and a safe correction remain unproven; this gate did not investigate or alter them.

## Firestore contention versus user-visible failure

The preserved Firestore log contains **99 warning occurrences** matching exactly `WARNING: Operation failed: Transaction lock timeout.` This counts warning records, not duplicate stack-message lines, unique HTTP requests or proven retry attempts. Warning stacks show `ReactiveLockManager.acquireLocks`, `FirestoreEmulatorHelper.commitHelper/internalCommit` and `CloudFirestoreV1.commit`.

Contention warnings alone do not fail the gate. Here, however, 19 actual HTTP 500 responses independently establish user-visible failure. No claim is made that every warning maps to a failed request, or that a successful warning means the historical cause was fixed.

## Execution and process evidence

Original Pilot integration test was copied into a disposable temporary directory; only repeat counts and evidence destinations changed. Existing assertions stayed intact. Additional release-envelope checks enforce the user's exact success/count requirements because the existing 100-way diagnostic only checked counts <=1. Original client timeout 55,000 ms, test/hook timeout 60,000 ms, request concurrency 20/100 and Functions timeout/concurrency/maxInstances were unchanged. Mode: `PILOT_IDEMPOTENT_ONLY`, storage `SCOPED_DC2`, demo project `demo-actorology-step2f`.

Vitest: 2 passed / 1 failed of 44 collected; remaining tests did not run after bail. Exit 1, duration 65.62 s. Failure: `BOUNDED_RELIABILITY_STOP:20-way-2`. The outer harness `LOCAL_COMMAND_FAILED:1` is a consequence of that recorded test failure, not its root cause.

Before teardown, authoritative/candidate queries succeeded and their counts/order were checkpointed. Test process snapshot: PID 27072, uptime 65.5375893 s, RSS 84,152,320 bytes; memory counters are included in the artifact. Functions/Firestore logs show live request execution followed by ordered emulator shutdown. No emulator crash or independently proven resource saturation is established.

Temporary instrumentation was confined to disposable compiled Functions. After shutdown, recompilation removed all diagnostic markers; restore exit 0. Production source was never instrumented. All 74 intended source/test pins and every pre-existing baseline file remain unchanged. Baseline status, hashes, raw safe logs, request timings, checkpoint and session are embedded in the sole JSON artifact.

## Next correction boundary — no implementation authority here

A separate narrow correction gate is required for the proven code-10 authoritative-transaction failure. It must determine a bounded safe resolution, preserve exact actor/production/server-day and stored-record validity, submitted immutability, and authority-before-candidate ordering. Arbitrary Firestore failures must not become success. No timeout increase, concurrency reduction or architecture redesign was implemented or authorized by this failed gate.
