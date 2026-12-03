# Actor Pilot — final bounded reliability report

Authority: Product Owner attachment `95b5736f-4323-4260-8220-9e2bd5ba285d`. Date: 2026-10-01. Verdict: **BLOCKED**. Immediate-stop rule applied; no functional correction.

## Required 48-item report

| # | Item | Current evidence |
|---:|---|---|
| 1 | Branch/HEAD | `fix/daily-check-encryption-key-init-race-v0.1` / `f39312e9487a78bc9e785c6dd564a31731c585d2`; staged 0 |
| 2 | Functional Drift | 0 across 74 intended pins; all pre-existing file hashes unchanged |
| 3 | 20-Way Runs Completed | 2 attempted batches: 1 clean, 1 failed; 28 not started |
| 4 | 20-Way Requests | 40 of planned 600 |
| 5 | 20-Way 200 Count | 21 |
| 6 | 20-Way 500 Count | 19 |
| 7 | 20-Way Timeout Count | 0; transport failures 0 |
| 8 | Lock-Timeout Warning Count | 99 exact warning occurrences, across the entire emulator execution |
| 9 | Authoritative Integrity | PASS observed scope: exactly 1 per attempted identity; stored identity/answers checked by original assertions in clean run; failed batch count/order checkpointed before teardown |
| 10 | Canonical Integrity | PASS observed count/order scope: exactly 1 per attempted identity |
| 11 | Candidate-Only | 0 for both attempted identities; authority-before-candidate true |
| 12 | 100-Way Runs | 0 — NOT RUN |
| 13 | 100-Way Requests | 0 of planned 300 |
| 14 | 100-Way 500 Count | NOT RUN, not an observed-zero success claim |
| 15 | 100-Way Timeout Count | NOT RUN |
| 16 | Different Actor | NOT RUN — immediate stop |
| 17 | Different Production | NOT RUN |
| 18 | Auth Negative | NOT RUN |
| 19 | Approval Negative | NOT RUN |
| 20 | Membership Negative | NOT RUN |
| 21 | Consent Negative | NOT RUN |
| 22 | Malformed Morning | NOT RUN |
| 23 | Client Mode Control | NOT RUN; resolver source unchanged |
| 24 | Storage Mode Control | NOT RUN; storage-mode source unchanged |
| 25 | Cold-Offline Regression | NOT RUN; gate status BLOCKED |
| 26 | DC-AUDIT-001 Regression | NOT RUN; prior independently resolved decision retained; no new contradictory evidence |
| 27 | Date-Transition Queue | NOT RUN; prior coverage gap open |
| 28 | Empty Offline-First | NOT RUN; prior coverage gap open |
| 29 | Mobile 360 | NOT RUN |
| 30 | Mobile 390 | NOT RUN |
| 31 | Mobile 393 | NOT RUN |
| 32 | Mobile 430 | NOT RUN |
| 33 | History | NOT RUN; static navigation is not acceptance |
| 34 | Rules | NOT RUN; Rules hashes unchanged |
| 35 | Focused Tests | Stress selection: 2 PASS / 1 FAIL, 44 collected; no subsequent full focused regression |
| 36 | Full Unit Tests | NOT RUN — stress prerequisite failed |
| 37 | Lint | NOT RUN |
| 38 | Build | Disposable Functions compile and restoration PASS; full web build NOT RUN |
| 39 | Functions TypeScript | noEmit NOT RUN; disposable compilation exit 0 is recorded separately |
| 40 | git diff --check | PASS, exit 0 |
| 41 | Historical 19x500 Classification | REPRODUCED failure signature: second run 1×200 / 19×500. New exception capture identifies authoritative transaction rejection. Does not retroactively prove every old failure's stack/cause |
| 42 | Historical 55s Classification | UNRESOLVED HISTORICAL CAUSE. No 55s timeout in current 40 requests; complete current envelope was not achieved |
| 43 | Residual Risk | Current user-visible same-identity convergence failure, open final-audit gaps and support delivery blocker; not merely accepted historical residual risk |
| 44 | Local Reliability Verdict | BLOCKED |
| 45 | Local Acceptance Eligibility | NOT ELIGIBLE |
| 46 | Commit Eligibility | NOT ELIGIBLE; no stage/commit performed |
| 47 | Remaining Release Blockers | Captured transaction-lock-timeout 500, unfinished stress/regression/gap coverage, support delivery; future operational monitoring/activation approval required |
| 48 | Deployment Eligibility | NO |

## Captured origin and evidence bounds

First captured request: `6ff1a327-69c3-43d9-9726-644a0e19d578`; Error / gRPC 10 (`ABORTED`) / `Transaction lock timeout`; cause not supplied. Last application operation: `AUTHORITATIVE_TRANSACTION`, at the awaited transaction in `functions/src/routes/me.ts:247`. Generic handler `setupErrorHandler` (`functions/src/middleware.ts:215`) emitted HTTP 500 with `INTERNAL_SERVER_ERROR`, preserving client exception privacy. All 19 safe captures show the same code/message/operation.

Firestore warning stacks include commit lock acquisition. This is direct current failure evidence, not timing-based inference, not ALREADY_EXISTS proof, and not an infrastructure-flake or saturation excuse. Exact lock ownership/retry history and a safe correction remain outside this stopped gate.

Before teardown, both identity runs had authoritative 1/candidate 1, candidate-only 0 and authority-first true. Counts do not alone prove that every stored health field is correct; failed-batch payload/schema validation was not reached after the immediate-stop envelope check. The prior independent audit remains unmodified.

The governance, Firebase-security, synthetic-E2E and release-audit skills kept execution synthetic/demo-only and prevented correction, promotion or external actions. The new direct instruction authorizes this bounded local validation and four final evidence files, not general implementation or cloud authority. Manifest audit: 696 registered files, missing 0, four pre-existing hash mismatches (`src/services/checkinSubmission.ts`, `src/stores/useOfflineQueueStore.ts`, `functions/src/middleware.ts`, `src/firebase/config.ts`). These are preserved rather than reconciled; this is not a Manifest hash-integrity PASS. Manifest and all frozen/pre-existing files have zero current drift.

Only the three requested documents and sole JSON artifact were added to the repository. Harness copies, safe raw logs, checkpoint, baseline hashes and emulator builds were temporary. Their evidence is embedded in `artifacts/actor-pilot-bounded-reliability/actor-pilot-bounded-reliability.v0.1.json`. Temporary instrumentation was rebuilt away; production sources contain no newly added diagnostic logger. No timeout, concurrency, maxInstances, original assertion, rate-limit/storage policy, UX, Rules or dependency change.

## Final gate

ACTOR PILOT BOUNDED RELIABILITY GATE BLOCKED

CURRENT RELEASE CANDIDATE 20-WAY RELIABILITY = BLOCKED

CURRENT RELEASE CANDIDATE 100-WAY ROBUSTNESS = BLOCKED

DAILY CHECK DATA INTEGRITY = PASS (observed count/order scope only)

HISTORICAL 19x500 = REPRODUCED

HISTORICAL 55S CLIENT TIMEOUT = UNRESOLVED HISTORICAL CAUSE

COLD-OFFLINE REGRESSION = BLOCKED (not run)

DATE-TRANSITION QUEUE = BLOCKED (not run)

EMPTY OFFLINE-FIRST NEGATIVE = BLOCKED (not run)

MOBILE / HISTORY COVERAGE = BLOCKED (not run)

LOCAL IMPLEMENTATION RELIABILITY ACCEPTANCE = BLOCKED

LOCAL IMPLEMENTATION COMMIT = NOT ELIGIBLE

SUPPORT DELIVERY = RELEASE BLOCKER

PILOT DEPLOYMENT / ACTIVATION ELIGIBILITY = NO

No code correction. No Manifest update. No stage. No commit. No deploy.
