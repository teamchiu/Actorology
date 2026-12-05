# Pilot scoped authoritative create-once — final local correction report

Evidence: `artifacts/pilot-scoped-create-once/FINAL_EVIDENCE.v0.1.json`, `SOURCE_HASH_AUDIT.json`, preserved first/fresh HTTP ledgers, emulator logs, validation logs and regression results/screenshots. This is local implementation acceptance, not independent acceptance or rollout authorization. No new pre-correction reproduction gate was run.

| # | Required item | Result |
| --- | --- | --- |
| 1 | Branch/HEAD | `fix/daily-check-encryption-key-init-race-v0.1` / `f39312e9487a78bc9e785c6dd564a31731c585d2` unchanged |
| 2 | Staged State | 0 |
| 3 | Pilot Mode Eligibility | Server `PILOT_IDEMPOTENT_ONLY` only; client hints cannot activate |
| 4 | SCOPED_DC2 Eligibility | Both server Pilot mode and SCOPED_DC2 required |
| 5 | Legacy/Rolling Exclusion | Preserved; no create-once activation |
| 6 | Old Transaction Path | Preserved for non-Pilot and Legacy/Rolling |
| 7 | New Create-Once Path | Existing lookup → one scoped CREATE → exact verified reuse on eligible error |
| 8 | Deterministic Authority ID | Frozen `dc2:${encodeURIComponent(actorId)}:${encodeURIComponent(productionId)}:${serverKstDate}` unchanged |
| 9 | CREATE Success | One immutable authority; 43 observed create wins |
| 10 | ALREADY_EXISTS Handling | 146 observed collisions; exact authority verification before success |
| 11 | Exact Record Verification | Actor/production/server date, metrics date, server marker, answer/metrics objects, timestamps present and version/contract checks; frozen storage decision also required |
| 12 | Wrong Actor | Negative PASS; no success/candidate/overwrite |
| 13 | Wrong Production | Negative PASS |
| 14 | Wrong Date | Negative PASS |
| 15 | Corrupt Record | Negative PASS |
| 16 | Unknown Create Outcome | Structured UNAVAILABLE/DEADLINE_EXCEEDED requires valid exact scoped authority; missing/corrupt/read-failure remains failure. Other/unknown errors not converted |
| 17 | First-Writer-Wins | Focused differing-payload test and every stress run PASS |
| 18 | Winner Payload Preservation | Every stress run PASS; no overwrite |
| 19 | Canonical Ordering | Authority before candidate PASS; implementation unchanged |
| 20 | Candidate-Only | 0 |
| 21 | F1–F12 Results | New suite 43 PASS; combined focused suite 85 PASS / 0 FAIL |
| 22 | Authoritative Transaction Invocation Count | 0, disposable compiled-route observation across both processes |
| 23 | 20-Way Runs | 30, first process |
| 24 | 20-Way Requests | 600 |
| 25 | 20-Way 500 | 0 |
| 26 | 20-Way Timeout | 0 |
| 27 | 20-Way ALREADY_EXISTS | 105 |
| 28 | 20-Way Authority | Exactly 1/run; 30 total |
| 29 | 20-Way Canonical | Exactly 1/run; 30 total |
| 30 | 100-Way Result | 3 × 100 = 300 HTTP 200; 500/timeout 0; authority/candidate 1/run; ALREADY_EXISTS 8 |
| 31 | Fresh-Process Result | Fully stopped/restarted local emulator/test processes; 10 × 20 = 200 HTTP 200; 500/timeout 0; authority/candidate 1/run; ALREADY_EXISTS 33 |
| 32 | Total New Reliability Requests | 1,100; 43 runs; 43 authorities and candidates; no integrity violation |
| 33 | B1 Date Transition | Existing focused browser regression PASS; no redesign |
| 34 | B2 History Privacy | PASS; raw health not exposed |
| 35 | B3 Legacy Browser | 1 PASS |
| 36 | B4 Empty Offline | Installed shell/unauthed offline guidance PASS |
| 37 | B5 Evidence Isolation | Unique new output paths; historical evidence unchanged; archived generated TS fixture uses `.ts.txt`, not a source input |
| 38 | Morning | Emulator 6 PASS; browser 9 PASS |
| 39 | Cold-Offline | 17 PASS |
| 40 | LEGACY_COMPAT | 5 PASS |
| 41 | ROLLING_COMPAT | 6 PASS |
| 42 | SCOPED_DC2 | Preserved non-Pilot scoped path: 12 PASS / 2 filtered SKIP; Pilot scoped path: 1,100-request envelope PASS |
| 43 | Stale Client Guard | Focused and emulator negatives PASS |
| 44 | Security Negatives | Existing filtered suite 10 PASS / 12 SKIP; skipped tests are not claimed PASS |
| 45 | DC-AUDIT-001 | Existing focused browser key-race regression 6 PASS; independently resolved finding preserved |
| 46 | Rules | Existing 7 tests PASS; no Rules changes |
| 47 | Full Unit | 566 PASS / 142 SKIP / 0 FAIL |
| 48 | Browser Acceptance | Combined 47 PASS / 4 SKIP / 0 FAIL; Final Five focused browser suite 2 PASS |
| 49 | Lint | `npm.cmd run lint` PASS, including final evidence-isolation rerun |
| 50 | Build | `npm.cmd run build` PASS |
| 51 | Functions TypeScript | `node node_modules/typescript/bin/tsc --project functions/tsconfig.json --noEmit` PASS |
| 52 | git diff --check | PASS |
| 53 | Privacy Drift | 0: no health/note/token/payload logging, Production access expansion, direct client authority write or plaintext cache introduced |
| 54 | Runtime Files Changed | New `functions/src/dailyCheckCreateOnce.ts`; minimal `functions/src/routes/me.ts` wiring. Frontend runtime changes 0 |
| 55 | Unexplained Files | 0 against pre-work snapshot; all unrelated dirty bytes preserved |
| 56 | Final Verdict | Narrow local correction PASS; residual observations below preserved |
| 57 | Independent Re-Audit Eligibility | Eligible, not independently accepted |
| 58 | Commit Eligibility | NOT ELIGIBLE |
| 59 | Deployment Eligibility | NO |

## Evidence limitations and residual observations

- Firestore lock-timeout warning occurrences: first process 464; fresh process 254; total 718. This does not mean all Firestore transactions disappeared. Only the eligible authoritative branch has measured transaction invocation count 0.
- Unchanged Canonical path emitted 19 `CANONICAL_INTERNAL_FAILURE` / `OPERATOR_REVIEW_REQUIRED` events in the fresh process. All responses were HTTP 200 and final candidate count was exactly 1/run, candidate-only 0. Preserve this for independent review; no Canonical redesign/fix was authorized or performed. These events are not hidden or described as infrastructure flakes.
- Offline browser logs include Firestore UNAVAILABLE and metadata lookup warnings; cold emulator shutdown logged SIGKILL. Required assertions passed; warnings remain in raw logs.
- First-process runtime hashes remained unchanged. One authorized focused mock test was updated during that run; session source-drift output records that test change. Fresh-process source drift was 0. It is not a runtime change.
- 100-way ledger enforces status/count/final authority, candidate and winner-payload integrity. It does not separately assert every response-body identity; do not claim 300 independent response-body identity assertions.
- Timestamp validation checks presence, not arbitrary timestamp object structure. Existing frozen write payload/schema remains unchanged; tests demonstrate the specifically enumerated identity and contract failures.
- Future rollout requires fully propagated new server code, explicit approved server flags, no unsupported old Pilot writer and satisfied target legacy live-state prerequisites. No cloud state was inspected or changed in this gate.
- SUPPORT DELIVERY remains a separate release blocker. Historical reconciliation failure subconditions are not claimed resolved; the execution-version authorization expressly permits avoiding that transaction architecture without another reproduction gate.

## Commands and runners actually executed

- Focused: `node node_modules/vitest/vitest.mjs run --maxWorkers=2 --reporter=verbose src/__tests__/dailyCheckCreateOnce.test.ts src/__tests__/dailyCheckTransactionContention.test.ts src/__tests__/dailyCheckPilotRoute.test.ts`.
- Full unit: `npm.cmd test -- --maxWorkers=2`.
- `npm.cmd run lint`; `npm.cmd run build`; Functions TypeScript command above; `git diff --check`.
- Isolated harness: `node .../actorology-create-once-20261002/accept.mjs first` and `.../accept.mjs fresh`, preserving 20/100 concurrency and original client/test deadlines. Exact harness/config sources are archived under the evidence directory.
- Regression runner: `node .../actorology-create-once-20261002/regressions.mjs compat rolling scoped morning security rules warm cold morning-browser actor five-browser key`. Exact generated runner sources, commands and logs are archived. Twelve sessions exited 0. Filtered skips remain separately reported.
- Source hashes captured before and after; unrelated dirty preservation/Manifest hash/stage/HEAD checked. Diagnostic instrumentation existed only in disposable compiled emulator code and was removed; markers remaining 0. Generated Functions/lib files in the worktree were not edited.

PILOT SCOPED AUTHORITATIVE CREATE-ONCE CORRECTION PASS

PILOT SCOPED AUTHORITY TRANSACTION = REMOVED

AUTHORITATIVE TRANSACTION INVOCATIONS IN PILOT SCOPED PATH = 0

DETERMINISTIC CREATE-ONCE AUTHORITY = PASS

ALREADY_EXISTS → EXACT RECORD REUSE = PASS

FIRST-WRITER-WINS = PASS

20-WAY CONVERGENCE = PASS

100-WAY CONVERGENCE = PASS

FRESH-PROCESS CONVERGENCE = PASS

TOTAL 1,100 REQUEST ENVELOPE = PASS

DAILY CHECK DATA INTEGRITY = PASS

B1–B5 REGRESSION = PASS

LEGACY / ROLLING COMPATIBILITY = PASS

COLD-OFFLINE REGRESSION = PASS

PRIVACY / SECURITY BOUNDARY = PASS

ELIGIBLE FOR INDEPENDENT FINAL RE-AUDIT

LOCAL IMPLEMENTATION COMMIT = NOT ELIGIBLE

SUPPORT DELIVERY = RELEASE BLOCKER

PILOT DEPLOYMENT / ACTIVATION ELIGIBILITY = NO

No Manifest update.
No stage.
No commit.
No deploy.
