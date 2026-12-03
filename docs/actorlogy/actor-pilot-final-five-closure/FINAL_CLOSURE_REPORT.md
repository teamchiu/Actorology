# Actor Pilot — Final Five Release Blockers Closure

Local synthetic-only correction and verification. This report supersedes no
historical evidence. Product Owner authority is the Final Five attachment and
the explicit installed-app/unauthenticated B4 clarification. No Manifest,
stage, commit, cloud state, deployment or activation change is authorized.

## 1. Branch / HEAD

`fix/daily-check-encryption-key-init-race-v0.1`;
`f39312e9487a78bc9e785c6dd564a31731c585d2`. Sprint baseline and final
comparison are in the accompanying inventory.

## 2. Staged State

0. Existing unrelated dirty files are preserved. Whole-worktree Git diffs
include earlier authorized work and are not attributed to this sprint.

## 3. B1 Reproduction

Pre-correction focused negative test observed a retained D1 payload submitted
with D2 expected identity. This is unsafe date reassignment, not a stress flake.

## 4. Date-Transition Root Cause

`useOfflineQueueStore.flushQueue` obtained a fresh server date but did not
compare it with the retained answers' origin day before POST. A fresh clock
alone cannot authorize converting yesterday's answers into today's record.

## 5. Date-Transition Correction

Optional encrypted `serverSubmissionDay` is retained in bootstrap/draft/queue
metadata. Known same-day answers can sync. Unknown origin day, different
server day or device-day disagreement holds the queue and exposes review.
Morning review submits only after explicit confirmation; acknowledgement is
scoped to actor, production and original draft revision/instance. Newer or
unrelated drafts are not deleted. Existing-record replies preserve new edits.

## 6. D1→D2 Auto-POST Count

0, real-browser/local-emulator test `actor-final-five.spec.ts`.

## 7. D1→D2 Answer Preservation

Encrypted queue ciphertext/IV/ID/date remain byte-equivalent before review;
authority count is 0. Retained Morning draft reloads. Explicit review produces
one verified HTTP 200, authority count 1 and acknowledged queue count 0.
The old date metadata does not become server authority.

## 8. Same-Day Sync

Focused unit test passes known server-day equality. Warm/cold real-browser
regression final results are recorded below; do not infer them from this unit
test alone. Legacy records without optional proof remain readable, but
unknown-day Morning queue items are not automatically submitted.

## 9. Server Date Authority

Existing `/api/me/window` GET remains authoritative. Client metadata is a
safety guard only. No server date contract, document identity or clock change.
No extra clock request was retained in `verifyActorContext`; its source hash
matches the sprint baseline.

## 10. B2 Raw History Fields Found

Pre-correction History displayed `fatigue`, `mentalTension`, `energyLevel`,
`perceivedRecovery`, `focusArea` and `sceneDemand` directly from `day.answers`.
The independent browser reproduction found six `dt` fields rather than zero.

## 11. History Privacy Correction

`src/routes/me/trends.tsx` uses existing bounded submission-date lookup and
projects `{date}`. It renders date and Submitted only, using the authenticated
actor and an assigned production. Scope changes immediately hide stale data
and late responses are cancelled. No health-score/science change.

## 12. Raw Health DOM Check

PASS: `dt/dd` count 0; synthetic raw six-value sentinels, private notes,
readiness and hidden JSON fields absent from History HTML. No raw metrics
retained in the History view state.

## 13. Cross-Actor History

PASS: other-actor synthetic date absent; cancelled old-scope response cannot
populate a new actor's History.

## 14. Cross-Production History

PASS: other-production synthetic date absent. No assigned production means
no query. Display is bounded to 28 latest records; 7/14/28 controls mean record
counts, not all submissions in a week.

## 15. B3 Legacy Failure Reproduction

Old `daily-check-offline.spec.ts` expected `.clinical-checkin-screen` and the
legacy six-question UI at `/me/checkin`. Actual route is approved Morning.
The pre-correction browser reproduction failed at that obsolete selector.

## 16. Legacy Failure Classification

STALE TEST CONTRACT. Frozen `ACTOR_FLOW.md` specifies Morning at this route
and Legacy as a compatibility boundary. This classification does not excuse
subsequent warm queue failures, which are recorded separately.

## 17. Legacy Correction

Browser steps use approved Morning groups while preserving encrypted
reload, real POST, wrong-production rejection, 429/503 retention, scoped and
legacy lookup, and device-clock independence assertions. Harness captures
known origin day before going offline. Coalesced background flush is observed
asynchronously within the existing expectation deadline, not forced synchronous.
No timeout, rate-limit or runtime policy was increased to produce PASS.

## 18. LEGACY_COMPAT

PASS: 5 integration tests, `compat-1790902014532`.

## 19. ROLLING_COMPAT

PASS: 6 integration tests, `rolling-1790902071089`.

## 20. SCOPED_DC2

PASS: 12 tests / 2 intentionally skipped stress cases,
`scoped-1790902121504`. Independent contention suite runs the stress workload;
these two skips are not counted as stress PASS.

## 21. Stale Client Guard

Integration/browser identity guards retain mismatch queue entries and do not
cache a different production's success. Existing Legacy/scoped lookups and
server-date identity verification remain covered, not loosened.

## 22. B4 Empty Offline Reproduction

Installed/cached unauthenticated offline startup formerly remained behind
the loading screen. Focused pre-fix reproduction failed. A wholly uncached
offline browser separately failed native network loading; it is not supported.

## 23. Empty Offline Correction

`src/App.tsx` checks offline unauthenticated startup before the loading return.
It displays “처음 사용하려면 인터넷 연결이 필요해요.” and a retry action.
No fabricated verified actor/production context and no Morning access.

## 24. Fresh Offline Morning Access

0. Fresh means installed app files with no prior actor authentication/setup,
as explicitly approved by the Product Owner. Actual network is disabled before
opening the new tab; no auth/API request, spinner or Morning form is accepted.

## 25. Verified Actor Cold Offline

PASS: 17 tests, `cold-1790920719964`. Native IndexedDB/WebCrypto and installed
service-worker shell are used; no in-memory replacement is represented as
cold-browser evidence.

## 26. B5 Overwritten Screenshots

Five historical Morning screenshots were overwritten before this sprint.
Names and historical SHA-256 pins are in `EVIDENCE_INTEGRITY.md`. Their
currently available bytes are preserved against the sprint baseline.

## 27. Exact Original Recovery Status

ORIGINAL SCREENSHOT BYTES = UNRECOVERABLE / NOT AVAILABLE

No Git-history or inspected local copy matched the original pins. No claim
of historical byte restoration is made.

## 28. New Evidence Screenshots

POST-CORRECTION RELEASE EVIDENCE, not historical originals. Selected run
`five-browser-1790921064034`: 28 screenshots, 7 states × 4 widths.
All 28 final PNG hashes exactly match the previously visually inspected
`five-browser-1790902241213` captures; no changed image is silently substituted.
Per-image source-run and SHA-256 evidence is in `inventory.v0.1.json`.

## 29. Evidence Output Isolation

Test-local output paths and unique temporary runner folders; export into a
unique run directory with changed-byte overwrite rejection. Old reports,
screenshots and root test-results are not overwritten. Failed runs are kept.

## 30. 20-Way Regression Runs

BLOCKED: final run `soak-1790921127907` stopped at `20-way-2` after actual
server failures. Completed only 2 of the required 10 repetitions.
`20-way-1`: 20 HTTP 200; `20-way-2`: 2 HTTP 200 / 18 HTTP 500.
See `CONTENTION_REGRESSION_FAILURE.md`. Earlier sprint run
`soak-1790900166579`: 10 runs × 20 requests, 200 HTTP 200.
Historical 900-request evidence remains historical, not a new execution.

## 31. 20-Way 500 Count

Final run: 18 actual HTTP 500, all in `20-way-2`; code 10 / transaction lock
timeout at AUTHORITATIVE_TRANSACTION. This is a direct functional regression,
not an infrastructure flake. Earlier stress runs' 0 does not replace this.
Intentional negative controls are separately retained.

## 32. 20-Way Timeout Count

Final run: 0 client timeouts / 0 transport failures. Deadlines and retry
policies unchanged. Absence of client timeout does not excuse server failure.

## 33. Authority Counts

Final run: exactly 1 authority per completed workload, including the failing
20-way group. This invariant alone is insufficient for acceptance.

## 34. Canonical Counts

Final run: exactly 1 candidate per completed workload;
`CANDIDATE_ONLY=false`. Legacy remains authoritative.

## 35. 100-Way Regression

Final run: NOT EXECUTED after bounded stop at `20-way-2`. Earlier
`soak-1790900166579` and `soak-1790920037020` each included a passing 100-way
workload (100 HTTP 200, authority 1, candidate 1); this does not establish a
final clean regression. No algorithm was changed during this sprint.

## 36. Morning Regression

PASS: 6 emulator integration tests, `morning-1790902173628`.

## 37. Offline Regression

Date transition/unknown proof negative unit probes and browser explicit-review
flow PASS. Warm 1 PASS and full cold 17 PASS are recorded below. Final native
browser review/queue deletion also PASS in `five-browser-1790921064034`.

## 38. History Regression

PASS: 3 focused unit tests plus real-browser synthetic sentinel/scope probes.

## 39. Mobile 360

7 screenshots visually inspected; no horizontal overflow, primary targets
≥44 CSS px in browser assertions.

## 40. Mobile 390

Same 7 states inspected and overflow/primary target checks PASS.

## 41. Mobile 393

Same 7 states inspected and overflow/primary target checks PASS.

## 42. Mobile 430

Same 7 states inspected and overflow/primary target checks PASS.

## 43. Accessibility

Readable neutral text/status labels and existing focus styles retained;
pending is never completion, no colour-only state. UI/UX skill influenced
explicit offline/review copy, bounded History and touch-size verification.
Full-page capture fixed-nav overlap is documented, not hidden. Full screen
reader, keyboard-focus-obscuring, enlarged-text, landscape and native-device
certification were not performed and are not claimed.

## 44. DC-AUDIT-001

Not reopened. Native key-race browser suite PASS: 6 tests,
`key-1790902225427`. Key initialisation/encryption algorithms unchanged.

## 45. Rules

PASS: 7 emulator Rules tests, `rules-1790902212235`. Rules files unchanged
against the sprint baseline. No Production-role expansion.

## 46. Focused Tests

PASS: final focused run 56 tests across 9 files, including the negative probe
that preserves a newer queue revision from the same draft instance.
`validation-1790920922389`; exit 0. Earlier focused subsets are not added to
this count as independent unique tests.

## 47. Full Unit Tests

PASS: final completed run 523 PASS / 90 SKIP; 58 passed / 12 skipped files,
`validation-1790920922389`, exit 0. Earlier 522/90 results are retained.
One intervening full rerun failed the fast-input smoke test because it omitted
explicit review of unknown origin day. The test now follows the guard rather
than bypassing it. Another intervening run failed a JSDOM positive encrypted
deletion attempt with no IndexedDB; that positive assertion is performed by
the native browser, while JSDOM tests the no-deletion negative path.

## 48. Morning Browser

PASS: 9 tests, `morning-browser-1790901861364`. Local emulator networking
warnings remain in its log; they do not replace the functional assertions.

## 49. Cold-Offline Browser

PASS: 17 tests, `cold-1790920719964`. First final-series run: 9 PASS / 8 FAIL, all at an obsolete exact
bootstrap field allowlist missing optional encrypted `serverSubmissionDay`.
Correction permits that one optional field only and keeps all privacy keys
strict. Subsequent mandatory-proof expectation was also incorrect for legacy
bootstrap compatibility; failure retained. No runtime guard was weakened.

## 50. Legacy Browser

PASS: 1 real browser test, `warm-1790920651260`.
Origin proof capture and reload/background-flush ordering defects in
the harness were corrected. Empty POST observations are retained, not called
infrastructure flake or represented as product PASS.

## 51. Actor Pilot Browser

PASS: 12 / 4 SKIP, `actor-1790901175428`. First happy flow uses a real local
POST; error fixtures are explicit synthetic mocks. Skips cover dedicated
cold/partial, dedicated Morning NO-support, separate capture and unimplemented
support delivery. Earlier origin-5178 CORS rejection and 3 later failures remain
recorded. Origin corrected to already-allowed 5173; no CORS policy change.
Exact cause of earlier auth-context failures is not claimed fully proved.

## 52. Lint

PASS, exit 0 in final validation. Earlier History setState-in-effect lint
failure corrected with scope-derived loading; no suppression.

## 53. Build

Final client production build PASS, exit 0. Browserlist age warning retained;
dependencies were not updated. Restricted subsequent build was interrupted,
not counted as a completed PASS.

## 54. Functions TypeScript

Final `tsc --project functions/tsconfig.json --noEmit` PASS, exit 0; no generated
repository Functions files rewritten by this sprint.

## 55. git diff --check

Final validation check PASS, exit 0. Existing CRLF notices are not whitespace assertion
failures. Final post-documentation check also completed PASS; the report has
all 64 requested sections. Staged files remain 0; branch/HEAD unchanged.

## 56. Privacy Drift

No new health-field exposure, role access, support delivery, score/science,
Rules or direct-read expansion. History's existing SDK still fetches full own
documents before local projection; zero health bytes on wire is not claimed.

## 57. Protected File Drift

Inventory currently records 0 protected baseline drift across 1,731 original
files excluding the exact authorised correction allowlist; 75 source pins
include before/after hashes and classifications. Backend, limiter, contention,
identity, key algorithms, Rules, environment, packages, config, Manifest and
frozen sources retain their sprint-baseline hashes. Final failing stress run
itself reports functional-source drift 0, restore code 0 and diagnostic marker
count 0; evidence-only file edits during that run are explicitly recorded.

## 58. Unexplained Files

0 in current inventory. Changes classify as DATE_TRANSITION_FIX,
HISTORY_PRIVACY_FIX, LEGACY_COMPAT_FIX, EMPTY_OFFLINE_UX_FIX, TEST_ONLY,
EVIDENCE_REMEDIATION or EVIDENCE_ONLY. Earlier dirty files are preserved.

## 59. Remaining Product Limitations

No fully uncached offline startup; unknown-day queues intentionally require
review; existing queue age/capacity limits unchanged. No historical migration.
History is bounded submission metadata, not a complete weekly report. Native
devices, accessibility certification and hosted E2E are not established.

## 60. Remaining Release Blockers

Support delivery remains a release blocker. Direct authoritative contention
regression (18 HTTP 500 at code-10 transaction failure) blocks this closure
gate. Exact failed reconciliation subcondition remains UNKNOWN; a separate
backend diagnostic/correction authorization is required, not a guessed fix.
All external/cloud and production activation authority remains inactive.

## 61. Final Five Closure Verdict

BLOCKED due to direct contention regression, despite B1–B5 individual
corrections passing their local checks. This is not Actor Pilot release
readiness and does not authorize any implementation commit.

## 62. Independent Re-Audit Eligibility

NOT ELIGIBLE: the required final contention regression failed. Mandatory
combined suite remains BLOCKED although default unit suite passes 523/90.

## 63. Commit Eligibility

LOCAL IMPLEMENTATION COMMIT = NOT ELIGIBLE. Stage and commit count 0.

## 64. Deployment Eligibility

PILOT DEPLOYMENT / ACTIVATION ELIGIBILITY = NO. No cloud mutation, real actor
access, push, PR, merge, deploy, migration or activation was performed.

## Commands and evidence

Actually executed: `npm test -- --maxWorkers=2`, `npm run lint`,
`npm run build`, Functions TypeScript `--noEmit`, `git diff --check`;
temporary isolated `run-regression.mjs` modes warm, cold, morning-browser,
compat, rolling, scoped, morning, rules, key, actor, five-browser and soak.
The wrapper calls existing demo-only emulator suites or Playwright tests,
retaining original timeout/retry settings and isolating outputs. Raw run logs,
JSON outcomes and failed sessions are preserved under the artifact directory.
The EPERM Firebase local-config attempts never reached functional assertions;
they are permission-startup failures, not functional PASS or stress flake.

ACTOR PILOT FINAL FIVE RELEASE BLOCKERS CLOSURE BLOCKED

DATE-TRANSITION AUTO-SUBMISSION = FIXED

HISTORY RAW HEALTH EXPOSURE = FIXED

LEGACY BROWSER COMPATIBILITY = PASS

EMPTY OFFLINE-FIRST UX = PASS

SCREENSHOT EVIDENCE INTEGRITY = RECONCILED

AUTHORITATIVE CONTENTION REGRESSION = BLOCKED

FULL TEST SUITE = BLOCKED

PRIVACY / SECURITY BOUNDARY = PASS

NOT ELIGIBLE FOR INDEPENDENT FINAL RE-AUDIT

LOCAL IMPLEMENTATION COMMIT = NOT ELIGIBLE

SUPPORT DELIVERY = RELEASE BLOCKER

PILOT DEPLOYMENT / ACTIVATION ELIGIBILITY = NO
