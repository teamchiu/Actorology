# Authoritative transaction contention correction — final local gate

Authority: Product Owner attachment `d2024fee-2630-437b-b7cd-1976076818f5`. Synthetic local work only, 2026-10-02. Governance, Firebase security, synthetic E2E and release-audit skills constrained the patch to exact-record reconciliation. No Manifest update, staging, commit, cloud mutation or deployment.

## Required 64-item report

| # | Item | Evidence / result |
|---:|---|---|
| 1 | Branch / HEAD | `fix/daily-check-encryption-key-init-race-v0.1` / `f39312e9487a78bc9e785c6dd564a31731c585d2`, unchanged |
| 2 | Baseline Staged State | 0; 1,723 pre-existing files and 74 source pins captured before this correction |
| 3 | Captured Root Cause | AUTHORITATIVE DAILY CHECK TRANSACTION LOCK CONTENTION; SDK Error / gRPC 10 ABORTED / Transaction lock timeout. Historical 55-second timeout remains a separate unresolved observation |
| 4 | Authoritative Transaction Read Set | Scoped `checkins/dc2:<encoded actor>:<encoded production>:<server KST date>` and legacy `checkins/<actor>_<server KST date>` |
| 5 | Authoritative Transaction Write Set | One unchanged `tx.create` selected by `decideDailyCheckStorage`; no overwrite |
| 6 | Existing Failure Behavior | Original transaction error reached sanitized middleware 500; committed same-identity authority was not read-reconciled |
| 7 | Correction Strategy | Existing transaction once; structured ABORTED only → two read-only exact authority reads → frozen storage decision → schema verification → existing result |
| 8 | Error Classification | Numeric 10, string `10`, exact string `ABORTED`; no message-only matching |
| 9 | ABORTED Matching | Focused injected-SDK tests PASS; unrelated 7/16/3/9/13/14/4/unknown/message-only errors stay failures |
| 10 | Exact Authority Reconciliation | Reuses only `kind=existing`; missing, duplicate, invalid, disallowed or unreadable authority preserves original error |
| 11 | Identity Verification | Frozen selector verifies actor/production/date and metrics date before reuse |
| 12 | Production Verification | Exact requested authorized production; different-production legacy slot is never reused |
| 13 | Server Date Verification | `localDateStr()` unchanged; requested stale date cannot select authority; wrong stored date rejected |
| 14 | Record Validation | Stored answers/metrics must be non-null non-array objects; Morning answers pass existing normalizer; no historical recalculation |
| 15 | Reconciliation Failure Behavior | Original exception preserved; candidate not called; no second transaction, retry loop, mutation or migration |
| 16 | Canonical Ordering | Existing candidate invocation remains after successful commit or verified exact authority; 33 stress batches prove authority first |
| 17 | Canonical Duplicate Handling | Existing idempotency marker transaction unchanged; exactly one candidate in each stress batch. Candidate document IDs are not asserted deterministic |
| 18 | Runtime Files Changed | `functions/src/routes/me.ts` narrow wrapper/import; new `functions/src/dailyCheckContention.ts`. No client runtime edits |
| 19 | Regression Test Added | `src/__tests__/dailyCheckTransactionContention.test.ts`, 29 PASS. Before correction: one winner succeeded, 19 injected ABORTED losers failed. Initial fixture omitted profile UID; corrected before baseline failure claim |
| 20 | Wrong Actor Negative | PASS; original error, no success or candidate |
| 21 | Wrong Production Negative | PASS; original error, no success or candidate |
| 22 | Wrong Date Negative | PASS; original error, no success or candidate |
| 23 | Corrupt Record Negative | PASS; invalid metrics date, null metrics/answers, array answers, malformed Morning value, dual authority and failed lookup |
| 24 | Twenty-Way Runs | 30 fresh identities completed; no failure-driven restart |
| 25 | Twenty-Way Requests | 600 |
| 26 | Twenty-Way HTTP Distribution | 600 × 200 |
| 27 | Twenty-Way 500 Count | 0 |
| 28 | Twenty-Way Timeout Count | 0; transport failures 0; client 55,000ms / test 60,000ms unchanged |
| 29 | Authoritative Counts | Exactly 1 per all 30 twenty-way and 3 hundred-way batches |
| 30 | Canonical Counts | Exactly 1 per all 33 batches |
| 31 | Candidate-Only Count | 0 |
| 32 | Contention Warning Count | 627 exact Firestore lock-timeout warnings across the soak session; not unique requests or HTTP failures |
| 33 | Hundred-Way Runs | 3 fresh runs, after thirty successful twenty-way batches |
| 34 | Hundred-Way Results | 300 × 200; 500/timeout/transport failures 0; exact authority/candidate 1/1 per run |
| 35 | Different Actor | Real HTTP emulator control: 20 different actors isolated, all successful, 1/1 each |
| 36 | Different Production | Real emulator control: requested productions each get their own record/candidate; prior record unchanged |
| 37 | Date Boundary | Server-owned day/stale client day and wrong stored day unit tests PASS. Queue date crossover independently FAILS (item 48); no real-clock emulator midnight warp claimed |
| 38 | Auth Negative | Real emulator 401; authority/candidate 0/0 |
| 39 | Approval Negative | Real emulator 403; 0/0 |
| 40 | Membership Negative | Real emulator 403; 0/0 |
| 41 | Consent Negative | Real emulator 403; 0/0 |
| 42 | Malformed Morning | Real emulator 422; 0/0; malformed retry remains rejected |
| 43 | LEGACY_COMPAT | Existing emulator compatibility suite 5 PASS; default limiter/storage semantics unchanged |
| 44 | ROLLING_COMPAT | Existing emulator suite 6 PASS; bridge and upgrade behavior unchanged |
| 45 | SCOPED_DC2 | Full Pilot HTTP source suite expanded to 30 twenty-way / 3 hundred-way runs, original assertions preserved and stricter stress envelope added: 44 PASS |
| 46 | Morning Regression | Existing real emulator server suite 6 PASS, including valid/invalid, YES/NO support, same-identity reuse; no support-delivery capability claimed |
| 47 | Cold-Offline Regression | Existing 17 real-browser cases PASS: 5 real emulator, 8 offline-local, 4 mock-error cases; no category conflation |
| 48 | Date-Transition Queue | BLOCKED. New `morningQueueDateTransitionAcceptance.test.ts` fails: queued `2026-10-01` payload is submitted with fresh `2026-10-02` identity without review. Queue runtime unchanged |
| 49 | Empty Offline-First | BLOCKED. Fresh context offline before first navigation: auth/bootstrap network requests 0, but required first-online-setup app notice absent. Existing first-time case preloads unauthenticated shell and is not equivalent |
| 50 | Mobile Matrix | Layout checks PASS for Home/Morning review/pending/completion/History at 360/390/393/430 (20 state-width combinations): no horizontal overflow and primary controls >=44px. Combined mobile/History gate BLOCKED by item 51 |
| 51 | History | BLOCKED. Real browser own/other actor and production fixtures: actor/production isolation and <=28 rendered records PASS; six raw legacy health-answer fields displayed, violating explicit no-raw-health requirement. No cross-project leakage found; count-bound is not a calendar-window claim |
| 52 | DC-AUDIT-001 | INDEPENDENTLY RESOLVED preserved; focused native Edge key tests 6 PASS, including same-context, multi-page, existing-key and non-destructive failure |
| 53 | Rules | Existing real emulator Rules suite 7 PASS; Rules/direct-write guard unchanged |
| 54 | Focused Tests | 16 files / 183 PASS; separate new queue acceptance negative 1 FAIL, deliberately not weakened |
| 55 | Full Unit Tests | 513 PASS / 1 FAIL / 89 SKIP; 55 passed files / 1 failed / 11 skipped, exit 1. Sole failure is item 48 |
| 56 | Browser Acceptance | BLOCKED: cold 17 PASS; key 6 PASS; historical Legacy offline browser test 1 FAIL (missing `.clinical-checkin-screen` on Morning route); supplemental 2 FAIL (History raw answers, missing strict empty-offline setup notice). Morning browser first run: 8 PASS / 1 online-support 90-second test timeout, root cause unresolved; rerun with unchanged assertions/deadlines and relocated screenshots: 9 PASS in 1.7 minutes. Prior failure not erased or called infrastructure flake |
| 57 | Lint | `npm.cmd run lint` exit 0 |
| 58 | Build | `npm.cmd run build` exit 0, rerun after new queue test; stale Browserslist warning recorded, no dependency update |
| 59 | Functions TypeScript | `node node_modules/typescript/bin/tsc --project functions/tsconfig.json --noEmit` exit 0; root compiler used, no generated repo Functions build edits |
| 60 | git diff --check | Exit 0; existing CRLF conversion notices are not assertion failures |
| 61 | Privacy Drift | No new roles, health-field response exposure, Rules, tokens, plaintext queue, support-note logging, App Check or dependencies. Four pre-existing Manifest discrepancies (`checkinSubmission.ts`, `useOfflineQueueStore.ts`, `middleware.ts`, `firebase/config.ts`) remain untouched; no Manifest integrity promotion claimed. Unrelated evidence isolation BLOCKED: five pre-existing generated Morning PNGs overwritten by original browser test paths; original hashes retained, exact backups not found |
| 62 | Diagnostic Instrumentation | Soak instrumentation confined to disposable compiled source; restoration exit 0, remaining markers 0; repo runtime marker search has no matches |
| 63 | Correction Verdict | BLOCKED overall: exact authority contention mechanism PASS, but date-transition, no-raw-health History and strict empty-offline setup acceptance fail; historical Legacy browser failure and Morning timeout retained; unrelated PNG evidence drift not hidden |
| 64 | Independent Re-Audit Eligibility | NOT ELIGIBLE FOR INDEPENDENT FINAL RE-AUDIT; local implementation commit NOT ELIGIBLE; Pilot deployment/activation NO |

## Smallest additional correction boundaries — not implemented

- Queue date transition: before Morning POST, compare the queued submission day with freshly verified server day; preserve encrypted item and demand explicit review on a mismatch. Do not automatically relabel old answers. This requires separate approval because offline runtime correction is outside this patch.
- History: real-browser evidence confirms six raw legacy fields rendered. Reconcile the explicit no-raw-health requirement with the existing direct-response page; minimum separate change would keep actor/production-isolated bounded submission metadata without raw answers. No removal/redesign is authorized here.
- Never-loaded offline profile: auth/bootstrap access is absent, but the required application notice is not rendered. Distinguish installed/cached unauthenticated shell from no shell at all; resolve the initial-install prerequisite/product expectation before claiming full empty-profile offline support.
- Historical Legacy browser test: verify a separately approved current-Morning test replacement or explicit historical classification. Do not change the Morning runtime back to six Legacy steps to satisfy a stale locator.

## Evidence and isolation

Durable artifact: `artifacts/actor-pilot-authoritative-contention-correction/authoritative-contention-correction.v0.1.json`, containing 74 before/after pins, new helper hash, 900 stress-request timings, HTTP distributions, controls, session records and log hashes. Temporary execution outputs: `C:/Users/강민균/AppData/Local/Temp/actorology-contention-20261002/`.

All pre-existing functional hashes except the authorized `me.ts` change remain identical. Mechanically reversing only this turn's route wrapper/import reproduces its pre-edit SHA-256 exactly, proving preservation of pre-existing route changes. HEAD and staged count remain unchanged. Existing `.env.example`, `functions/lib/**`, `.agents/**`, `.serena/**` and `agency-agents/**` work is preserved.

Evidence isolation exception: the first Morning browser wrapper relocated Playwright results but overlooked screenshot paths inside the source tests. It overwrote five existing generated PNGs in `docs/actorlogy/actor-morning-check-completion/`: `condition-390.png`, `error-429-390.png`, `offline-sync-review-390.png`, `online-support-review-390.png`, `support-390.png`. Exact pre-run SHA-256 values remain in the immutable baseline and final artifact. Existing prior-audit PNG copies do not match those hashes, and no byte-identical temporary backup was located. Do not claim these originals restored. This requires original-file recovery or explicit Product Owner acceptance of refreshed generated evidence; no Manifest hash reconciliation is performed. The earlier Legacy browser runner's `.last-run.json` metadata was restored byte-identically after saving its failure metadata separately.

## Commands actually executed

Working directory: `C:/Users/강민균/Desktop/Actorology`. Temporary runner root below: `C:/Users/강민균/AppData/Local/Temp/actorology-contention-20261002/`.

| Execution | Actual result |
|---|---|
| `node node_modules/vitest/vitest.mjs run src/__tests__/dailyCheckTransactionContention.test.ts --maxWorkers=1 --testNamePattern '20 requests reconcile'` before runtime patch | FAIL after fixture correction: one success, nineteen ABORTED errors |
| Focused contention + Pilot route tests, `--maxWorkers=1` | 36 PASS before additional negatives were added |
| Full contention file, `--maxWorkers=1` | 29 PASS after additional negatives |
| 16-file focused Vitest command, `--maxWorkers=2` | 183 PASS |
| New queue date-transition acceptance test, `--maxWorkers=1` | 1 FAIL |
| `npm.cmd test -- --maxWorkers=2` | Final run 513 PASS / 1 FAIL / 89 SKIP; earlier run before queue test collection 513 PASS / 89 SKIP; both retained distinctly |
| `npm.cmd run lint` | Twice, exit 0 |
| `npm.cmd run build` | Twice, exit 0 |
| `node node_modules/typescript/bin/tsc --project functions/tsconfig.json --noEmit` | Exit 0 |
| `git diff --check` and `git diff --cached --name-only` | Whitespace check exit 0; staged files 0 |
| `node <temporary runner root>/soak.mjs` | Exit 0, 44 tests PASS; 600 twenty-way + 300 hundred-way requests all HTTP 200 |
| `node <temporary runner root>/regression.mjs cold/compat/rolling/morning/rules` (separate invocations) | Respectively 17/5/6/6/7 PASS |
| `node <temporary runner root>/regression.mjs warm` | Exit 1; historical Legacy locator test FAIL |
| `node <temporary runner root>/acceptance.mjs cold` | Exit 1; History raw answers and strict empty-offline notice negatives FAIL |
| `node node_modules/@playwright/test/cli.js test --config <temporary runner root>/key.config.mjs` | Native Edge 6 PASS |
| `node <temporary runner root>/regression.mjs morning-browser` | 8 PASS / 1 test timeout, exit 1; screenshot path isolation incident documented above |
| `node <temporary runner root>/morning-rerun.mjs morning-browser` | 9 PASS / exit 0 / 1.7 minutes; same assertions/deadlines, screenshots and Playwright results relocated |

No command raised client/server/test deadlines, changed SDK retry policy, changed limiter configuration in repository code, or deployed resources. The soak's deliberate invalid-authority/stale-client controls may return sanitized 500; those negative-control responses are not counted as stress convergence failures. Firestore metadata lookup/offline warnings remain in logs; no unproven infrastructure-flake explanation is assigned.

## Files changed by this turn

- Functional: `functions/src/routes/me.ts`, new `functions/src/dailyCheckContention.ts`.
- New tests: `src/__tests__/dailyCheckTransactionContention.test.ts`, `src/__tests__/morningQueueDateTransitionAcceptance.test.ts` (the latter intentionally detects an unresolved acceptance defect).
- New report and durable artifacts: this report and `artifacts/actor-pilot-authoritative-contention-correction/**`.
- Generated test output: historical Legacy Playwright failure files under `test-results/daily-check-offline-real-b-fa3e9-gh-reload-and-verified-sync/`; preserve as diagnostic evidence. Existing `.last-run.json` restored to its captured hash.
- Unintended existing generated evidence changes: the five Morning PNGs enumerated above. They are not source/runtime changes and have not been silently reconciled into Manifest.

## Final gates

AUTHORITATIVE TRANSACTION CONTENTION CORRECTION BLOCKED

ROOT CAUSE = AUTHORITATIVE DAILY CHECK TRANSACTION LOCK CONTENTION

EXPECTED CONTENTION → EXACT AUTHORITATIVE REUSE = PASS

20-WAY HTTP CONVERGENCE = PASS

100-WAY HTTP CONVERGENCE = PASS

DAILY CHECK DATA INTEGRITY = PASS

AUTHORITY → CANONICAL ORDERING = PASS

LEGACY / ROLLING / SCOPED COMPATIBILITY = PASS

COLD-OFFLINE REGRESSION = PASS

DATE-TRANSITION QUEUE = BLOCKED

EMPTY OFFLINE-FIRST NEGATIVE = BLOCKED

MOBILE / HISTORY COVERAGE = BLOCKED

DC-AUDIT-001 = INDEPENDENTLY RESOLVED

NOT ELIGIBLE FOR INDEPENDENT FINAL RE-AUDIT

LOCAL IMPLEMENTATION COMMIT = NOT ELIGIBLE

PILOT DEPLOYMENT / ACTIVATION ELIGIBILITY = NO

No Manifest update. No stage. No commit. No deploy.
