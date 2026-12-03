# Actor Pilot — 19×500 convergence correction gate

Date: 2026-10-01. Authority: Product Owner attachment `84b89b8f-ac7e-4d7e-bceb-509ee086b845`.

## Outcome

BLOCKED: the required reproduction stop condition was reached without a 500. Ten fresh 20-way runs returned 200/200 HTTP 200. This does not resolve the previous independently observed 19 HTTP 500 responses. No functional correction or invented failure-mechanism regression was made. The historical failure is not classified as an infrastructure flake.

The governance, Firebase-security, synthetic-E2E and release-audit skills constrained this work to disposable demo emulators, privacy-safe diagnostics and evidence-only files. No cloud, Rules, Manifest, production authority, stage or commit changes were performed.

## Required report

1. **Baseline:** branch `fix/daily-check-encryption-key-init-race-v0.1`; HEAD `f39312e9487a78bc9e785c6dd564a31731c585d2`; staged files 0. Initial status/name-status/stat and complete file hashes are in `reproduce/baseline.json`. All 74 intended implementation pins and every pre-existing baseline file remain unchanged.
2. **Failure Reproduced:** NO. Ten completely clean 20-way runs reached the authorized stop condition. Warm-up/reuse sentinel: two additional HTTP 200 responses, excluded from the 200 stress requests.
3. **First 500 Request ID:** NOT CAPTURED — no 500 in this execution.
4. **Exception Class:** UNRESOLVED for the historical 19×500.
5. **Exception Code:** UNRESOLVED.
6. **Firestore/gRPC Code:** UNRESOLVED for a failing HTTP request. Firestore independently logged transaction lock-timeout warnings during this successful execution; these are not a captured application 500/gRPC code.
7. **Stack Origin:** No application-500 stack captured. Preserved Firestore warning stacks are insufficient to attribute the historical failure.
8. **Failure Classification:** J — unresolved. Do not assign A–I without the required failing-request evidence.
9. **Exact Race/Operation:** NOT PROVEN. Reviewed authoritative transaction at `functions/src/routes/me.ts:247`: transaction reads scoped and legacy references, applies `decideDailyCheckStorage`, returns exact-existing or creates its selected reference. Canonical work follows awaited authority success (`me.ts:271`). `coordinateEmulatorCanonicalWrite` delegates to `resolveCanonicalIdempotency` (`functions/src/writePath/canonicalIdempotency.ts:16`): deterministic idempotency marker, transaction lookup, payload-hash/record-ID checks, and atomic candidate/marker creation. Candidate document ID itself is allocated, not the deterministic marker. No evidence proves an escaped ALREADY_EXISTS/conflict caused the historical responses; no reconciliation catch was added.
10. **Data Integrity During Failure:** No failure occurred in this run. For all ten current runs: one authoritative record, one candidate, no candidate-only state, authority-before-candidate true. Historical audit also observed 1/1 despite 19×500; its underlying exception remains unknown.
11. **Correction Implemented:** NO, explicitly required by the non-reproduction boundary.
12. **Correction Scope:** Diagnostic scripts, local synthetic logs, JSON evidence and this report only. Runtime, policy, timeout, concurrency, storage, identity, UX, encryption, Canonical, Rules, Firebase configuration and dependencies unchanged.
13. **New Regression Test:** NOT ADDED — no exact captured failure mechanism; fail-before/pass-after cannot truthfully be demonstrated.
14. **20-Way Runs:** 10 reproduction runs; after-correction 20-run acceptance NOT RUN.
15. **20-Way Total Requests:** 200 reproduction requests; required after-correction 400 NOT RUN.
16. **20-Way HTTP Distribution:** 200 × HTTP 200; no other status. Original client timeout 55,000 ms, test timeout 60,000 ms; Functions timeout/concurrency unchanged.
17. **20-Way 500 Count:** 0 in reproduction; historical 19 not resolved or erased.
18. **20-Way Timeout Count:** 0; transport failures 0.
19. **Authoritative Counts:** exactly 1 in each of ten clean identities.
20. **Canonical Counts:** exactly 1 in each of ten clean identities.
21. **Candidate-Only Check:** 0 in every reproduction run.
22. **100-Way Result:** NOT RUN in this gate; post-correction prerequisite not reached. Prior audit result is not relabeled as a current correction result.
23. **Auth Negative:** NOT RUN in this gate; no correction/focused PASS.
24. **Membership Negative:** NOT RUN, including wrong-production/response-identity rejection revalidation.
25. **Consent Negative:** NOT RUN.
26. **Malformed Morning:** NOT RUN. Unapproved, unsupported stale-client and other security negatives were not included in the targeted reproduction selection.
27. **Storage Modes:** SCOPED_DC2 exercised in current reproduction; LEGACY_COMPAT/ROLLING_COMPAT NOT RUN. No mode-source/hash drift or client mode-authority change.
28. **Morning Regression:** Existing real-emulator single Morning/reuse sentinel PASS; complete Morning regression NOT RUN.
29. **Cold-Offline Regression:** NOT RUN in this gate. Prior independent evidence is retained, not claimed as a fresh run. No cold-offline functional changes.
30. **DC-AUDIT-001 Regression:** NOT RUN; previously independently resolved status preserved. Encryption implementation hashes unchanged; no new contradictory evidence.
31. **Rules:** NOT RUN; Rules file hashes unchanged.
32. **Focused Tests:** Reproduction selection: 11 PASS / 11 intentionally skipped, one test file. Ten stress tests plus original single/reuse sentinel. No failure-mechanism correction test.
33. **Full Tests:** NOT RUN — no correction/focused correction PASS, per stop condition.
34. **Lint:** Both new diagnostic scripts PASS, ESLint exit 0; full application lint NOT RUN.
35. **Build:** Disposable Functions build PASS before reproduction and again to remove instrumentation. Full web build NOT RUN.
36. **Functions TypeScript:** root compiler `--project functions/tsconfig.json --noEmit` PASS, exit 0.
37. **git diff --check:** PASS, exit 0. Existing LF/CRLF advisory warnings are not errors.
38. **Privacy Drift:** Functional hash drift 0; all pre-existing file hashes unchanged, including environment/Rules/packages/Manifest/frozen files. No new role access, health exposure, credentials or cloud changes. Diagnostic handler does not disclose exceptions to clients; allowed fields only, no health bodies/headers/tokens/keys. Existing structured audit logs retained without adding verbose per-request logging.
39. **Diagnostic Instrumentation Restored:** PASS. Instrumentation existed only in disposable compiled `me.js`/`middleware.js`; rebuilding that same disposable target removed all three diagnostic markers. Production source was never instrumented. Inert diagnostic helper scripts remain as evidence, not runtime imports.
40. **Correction Verdict:** BLOCKED — historical root cause unresolved. Non-reproduction is not a correction PASS; final acceptance must be rerun after a justified correction and its full acceptance sequence.

## Per-run evidence

| Run | HTTP 200 | 500 | Timeout | Authority | Candidate | Candidate-only | Authority first | Maximum client elapsed ms |
|---|---:|---:|---:|---:|---:|---:|---|---:|
| 1 | 20 | 0 | 0 | 1 | 1 | 0 | true | 33822 |
| 2 | 20 | 0 | 0 | 1 | 1 | 0 | true | 4881 |
| 3 | 20 | 0 | 0 | 1 | 1 | 0 | true | 860 |
| 4 | 20 | 0 | 0 | 1 | 1 | 0 | true | 4297 |
| 5 | 20 | 0 | 0 | 1 | 1 | 0 | true | 17262 |
| 6 | 20 | 0 | 0 | 1 | 1 | 0 | true | 4526 |
| 7 | 20 | 0 | 0 | 1 | 1 | 0 | true | 2237 |
| 8 | 20 | 0 | 0 | 1 | 1 | 0 | true | 2272 |
| 9 | 20 | 0 | 0 | 1 | 1 | 0 | true | 4107 |
| 10 | 20 | 0 | 0 | 1 | 1 | 0 | true | 7959 |

## Commands and evidence

Executed: `node scripts/pilot-daily-check-convergence-run.mjs` (exit 0); original Vitest config and test implementation with selection `single Morning|20 concurrent clean identity run`, `--maxWorkers=1 --bail=1`; temporary Functions compilation; Functions noEmit; diagnostic-script ESLint; Git read-only baseline and diff checks. Original assertions, deadlines, request concurrency and runtime configuration were not weakened.

Evidence directory: `artifacts/pilot-daily-check-convergence-correction/reproduce/`: `baseline.json`, `http-results.json`, `functions-and-test.log`, `firestore-debug.log`, `session.json`. Firestore log was copied immediately after this emulator run, before any other emulator could overwrite it.

The emulator SIGKILL line occurred during normal post-success shutdown, not a test-process failure. SDK/package and line-ending warnings remain recorded; dependencies were not upgraded.

Created: two diagnostic scripts, this report and new diagnostic artifacts. Modified existing functional/evidence files: none. Manifest untouched. No new mobile/History/date-transition/empty-offline audit-gap work.

## Final gate

ACTOR PILOT 19x500 CONVERGENCE CORRECTION BLOCKED

ROOT CAUSE = UNRESOLVED

20-WAY HTTP CONVERGENCE = BLOCKED

DAILY CHECK DATA INTEGRITY = PASS (observed reproduction scope only)

AUTHORITY → CANONICAL ORDERING = PASS (observed reproduction scope only)

COLD-OFFLINE REGRESSION = BLOCKED (not rerun in this gate)

DC-AUDIT-001 = INDEPENDENTLY RESOLVED (retained prior independent decision, not a fresh regression)

INDEPENDENT FINAL ACCEPTANCE = MUST BE RE-RUN

LOCAL IMPLEMENTATION COMMIT = NOT ELIGIBLE

PILOT DEPLOYMENT / ACTIVATION ELIGIBILITY = NO

No stage. No commit. No deploy.
