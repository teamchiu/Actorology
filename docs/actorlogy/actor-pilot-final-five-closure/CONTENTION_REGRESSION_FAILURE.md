# Direct Authoritative Contention Regression — BLOCKED

Final run: `soak-1790921127907`, local demo emulator only, SCOPED_DC2 /
PILOT_IDEMPOTENT_ONLY. No backend, limiter, transaction policy, timeout or
storage-mode correction was made in this sprint.

| Workload | Requests | HTTP 200 | HTTP 500 | Client timeout | Authority | Candidate |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| single-reuse sentinel | 2 | 2 | 0 | 0 | 1 | 1 |
| 20-way-1 | 20 | 20 | 0 | 0 | 1 | 1 |
| 20-way-2 | 20 | 2 | 18 | 0 | 1 | 1 |

`CANDIDATE_ONLY=false` and authority-before-candidate remain true. Those
invariants do not make 18 server failures safe convergence.

The unchanged bounded harness stopped with
`BOUNDED_RELIABILITY_STOP:20-way-2`. Suite result: 2 PASS / 1 FAIL; remaining
19 cases were not executed, including the final 100-way workload. The client
deadline remains 55,000 ms and test deadline 60,000 ms. No timeout increase or
repeated attempt to force a final PASS followed this failure.

## Actual failure evidence

`http-results.json` preserves every request ordinal, elapsed milliseconds,
HTTP status and machine-readable response code. Failed requests returned 500
with response code `500`, not client fetch timeouts. `functions-and-test.log`
contains captured exception records:

- exception class `Error`;
- code / grpcCode `10`;
- message `Transaction lock timeout`;
- last instrumented operation `AUTHORITATIVE_TRANSACTION`;
- stack origin Firestore grpc `callErrorFromStatus`, then Firestore client;
- example request ID `67309356-9c2a-47bf-91cd-97d4c3b24cf0`.

The Firestore log reports 101 transaction lock-timeout warnings. Warning
count is not the HTTP-failure count. The ledger records 18 actual HTTP 500s.
Synthetic health request bodies and credentials are not needed or included
in the request ledger.

## Proven path and unresolved cause

`functions/src/routes/me.ts:248` invokes
`reconcileDailyCheckContention(() => db().runTransaction(...), readAuthority, ...)`.
The transaction reads scoped/legacy documents, applies the existing storage
decision, and creates only the permitted authoritative document.

`functions/src/dailyCheckContention.ts:8` catches code 10/ABORTED, performs one
read-only exact-authority reconciliation, and succeeds only when the unchanged
storage decision proves a valid existing record. Its inner catch intentionally
rethrows the original transaction error, hiding whether reconciliation failed
because authority was not yet committed, read failed, identity/decision was
rejected, record shape was invalid or Morning normalization failed.

`me.ts` propagates that error with `next(e)`; the existing middleware maps an
unclassified error to HTTP 500. Canonical candidate is invoked only after
Legacy success. No CANDIDATE_ONLY path was observed.

PROVEN: authority transaction code-10 failure escaped safe reconciliation
and reached the HTTP error path. NOT PROVEN: which inner reconciliation check
failed for each request, why this run differs from the previous successful
runs, or whether an emulator-only condition explains the difference.

This is a direct functional regression, NOT an infrastructure flake.
Do not infer a retry, read-polling, timeout or limiter fix from this evidence.

## Required next boundary

A separately scoped diagnostic/correction review must capture the safe
reconciliation result immediately after ABORTED: authority presence/identity,
read failure class, storage-decision kind and validation outcome, without
health payloads. Any correction must retain submitted-record immutability,
identity checks, fail-closed behavior and Legacy-before-Canonical ordering.
Changes to the frozen backend require explicit authorization; this sprint
does not implement them or modify the approved policies.

Temporary compiled diagnostic instrumentation was restored: restore exit 0,
marker count 0. Functional-source drift during the failing run is 0. The
two concurrent file differences are this sprint's evidence-only report and
inventory, not implementation drift. HEAD unchanged; staged files 0.

Earlier `soak-1790900166579` and `soak-1790920037020` each passed 10×20 plus
1×100 (300 stress requests). They are retained as prior observations, not
substituted for the final failing run. Historical 900-request evidence is
also preserved and is not claimed as rerun.

AUTHORITATIVE CONTENTION REGRESSION = BLOCKED

NOT ELIGIBLE FOR INDEPENDENT FINAL RE-AUDIT

LOCAL IMPLEMENTATION COMMIT = NOT ELIGIBLE

SUPPORT DELIVERY = RELEASE BLOCKER

PILOT DEPLOYMENT / ACTIVATION ELIGIBILITY = NO
