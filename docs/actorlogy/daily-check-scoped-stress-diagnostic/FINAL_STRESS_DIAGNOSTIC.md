# Daily Check scoped 20-request stress — diagnostic-only evidence

Frozen branch `fix/daily-check-encryption-key-init-race-v0.1`, HEAD `f39312e9487a78bc9e785c6dd564a31731c585d2`. Corrected implementation snapshot `8f7781d9399418b66bd8a5bd545fd3a44b14de59d0e008187f196e0ad7505d53`. Local synthetic emulators only. No functional, storage-mode, rate-limit, retry-policy or timeout change; no Manifest/stage/commit/cloud/deploy/migration. Historical DC-AUDIT-001 independently resolved; independent acceptance remains BLOCKED.

## Final diagnostic result

1. Branch/HEAD — Expected branch and HEAD verified before/after; index empty.

2. Snapshot Integrity — Independent SHA256 of 32 implementation files matches corrected frozen snapshot; functional drift 0.

3. Failing Test — `tests/daily-check-identity.integration.test.ts` A/H at lines 59–76; runner `node scripts/daily-check-emulator-run.mjs`; 20 requests to local Functions `/me/daily-check`; expected 200/429 only, one authoritative and one candidate.

4. Original Failure Reproduction — Prior audit: two unchanged scoped executions each 13 PASS/1 FAIL, both fetch timeout, HTTP500 observed in concurrent workload. Current clean-start original suite 14/14 PASS; its first test recorded 12×200, 8×429, authoritative1/candidate1.

5. Request Path — 20 HTTP clients → Functions emulator → App Check/auth middleware → approved actor/trusted membership/consent → scoped+legacy pre-read → existing short-circuit or rate-limit transaction → history/health read → scoped+legacy authoritative transaction → post-commit Canonical coordinator → HTTP response. Exact source `functions/src/routes/me.ts:63-268`.

6. HTTP 500 Reproduction — Scoped stress 500 NOT REPRODUCED in clean suite or 266 instrumented requests. Two 500 logs in the clean original suite were from separate intentionally corrupted-legacy rejection tests, not A/H stress; no client health payload printed.

7. HTTP 500 Exception — Historical stress-500 exception class/message/stack UNAVAILABLE (old middleware emits sterile code only). Instrumented stress captured no 500 exception; all 55 instrumented application errors were `Error: TOO_MANY_REQUESTS`.

8. HTTP 500 Root Source — Historical stress-500 origin UNRESOLVED. The two current non-stress 500s follow `decideDailyCheckStorage` damaged legacy guard (`DAILY_CHECK_EXISTING_RECORD_INVALID`) and generic error mapper; do not attribute historical stress-500 to them.

9. Fetch Timeout Reproduction — Not reproduced in one clean original suite or 5 fresh +2 existing +14 ramp runs (266 total requests); prior two fetch timeouts preserved as evidence.

10. Timeout Classification — UNRESOLVED for historical failures. No per-request completion telemetry was retained in those runs, so `SERVER_EVENTUALLY_COMPLETED` versus `SERVER_HUNG` cannot be determined. Current timeouts 0.

11. Per-Request Timeline — 20-row table in `REQUEST_TIMELINE.md`; one fully observed fresh run, all 200, max 16645 ms. No failing 20-request run with ordinal telemetry exists; do not substitute passing table as failure trace.

12. Requests Sent/Received/Completed — Instrumented experiments sent266 distinct labeled submissions, 266 seen and 266 responses; preload sees two layers per request (536 raw `http_received`/`finished` events), which must not be counted as separate submissions. Historical failing run received/transaction/completed counts UNVERIFIED.

13. Direct Transaction Stress — PASS: 20 concurrent callback operations; success20/failure0; max3702ms; authoritative1 scoped/legacy0; candidate0 because HTTP/Canonical intentionally excluded. Uses route-equivalent read-both/redecide/create-one, default SDK attempts.

14. Existing-Record HTTP Stress — 2 independent ×20: 40×200, 500/timeout0, one scoped authoritative and candidate each. Existing short-circuit precedes limiter.

15. Fresh-Identity HTTP Stress — 5 independent ×20: all PASS; status distributions 20/0, 12/8, 13/7, 12/8, 12/8 (200/429); 500/timeout0; each final authoritative1 scoped, candidate1.

16. Five-Run Reproducibility — Current fresh20: 0/5 failure, 5/5 pass. Prior independent audit: 2/2 scoped suite failures. They are different observations; current success does not erase prior failure.

17. Concurrency Ramp — 1,2,4,8,12,16,20 repeated twice (14 runs), all PASS; 500/timeout0. Expected 429 begins at 16 in both ramp rounds. No reproducible failure threshold up to20 in this clean environment.

18. Rate Limiter Behavior — Policy max12 requests/hour, 15-min lockout. Fresh path pre-reads before limiter; once a concurrent request commits, later arrivals take existing-record shortcut and bypass limiter. Thus clean original 12×200/8×429, clean fresh first round 20×200, others 12/8 or13/7 are possible. No observed intended429 became500/timeout in instrumented runs.

19. Transaction Contention — Route authoritative tx reads scoped and legacy refs then creates one; rate limiter separately transacts on shared `_rate_limits` doc. Candidate idempotency is outside authoritative tx, only after accepted authority. Instrumented 596 transaction starts/931 callbacks over all runs show actual retries; all complete, no transaction exception. This does not prove historical contention absent.

20. Candidate Ordering/Postcondition — All 21 instrumented HTTP runs: final authoritative1, legacy0, scoped1, candidate1. Candidate coordinator is after transaction; 213 candidate_start/complete events observed; no candidate error in instrumented trace. Historical timed-out requests' postconditions UNVERIFIED.

21. Final Authoritative Record Count — Current 5 fresh +2 existing +14 ramp: exactly1 each. Historical failing run count not recorded because Promise.all aborted before assertions.

22. Final Canonical Candidate Count — Current 5 fresh +2 existing +14 ramp: exactly1 each. Direct transaction causal isolation candidate0 by design. Historical failing run count UNVERIFIED.

23. Firestore Emulator Health — Target ports verified free before clean start. No unexpected Firestore process exit in current completed logs. `SIGKILL` occurs only during Firebase CLI normal emulator teardown after script success. No emitted current memory/EBUSY/refused evidence. Prior socket resets cannot be assigned causal role.

24. Functions Emulator Health — Clean original and instrumented runs completed; no observed worker crash/restart in captured logs. 266 labeled requests all returned. Historical failing invocation queue/worker state unobserved.

25. Port/Process Clean-Start Result — Ports 18080,19099,15001,14400,14500 verified free before local clean start; original suite14/14 PASS. Initial sandbox attempt failed before requests (`EPERM` Firebase configstore read), separately retained and rerun with approved unsandboxed local diagnostic.

26. Harness Audit — Original harness uses synchronous child orchestration with inherited stdio; no unconsumed child pipe in original runner. No Promise.race/manual sleep in A/H; fetch uses `AbortSignal.timeout(55000)`, Vitest60000. No confirmed readiness/teardown/port-reuse defect. Harness contribution POSSIBLE, not proven.

27. Abort/Timeout Configuration — Client55,000ms; Vitest test/hook60,000ms; unchanged. A client timeout cannot be called test-only when server completion is unknown.

28. Emulator Teardown Analysis — After successful `emulators:exec`, Firebase CLI shuts down Firestore (SIGKILL emitted). No evidence teardown preceded any current request. Prior failing run teardown occurred after test failure; not proven cause.

29. Root Cause Classification — Historical stress server500: UNRESOLVED (allowed category). Historical client timeout: UNRESOLVED. Clean current experiments show normal convergence but cannot classify prior fault as flake.

30. Runtime Code Defect Status — NOT PROVEN. No current observed hidden duplicate/candidate side effect. Historical server500/timeout could still involve runtime and need instrumented failure reproduction.

31. Test Harness Defect Status — NOT PROVEN. Timeout 55s may be insufficient under exceptional contention, but legitimate worst-case duration is not established. No timeout change authorized.

32. Emulator/Environment Defect Status — NOT PROVEN for historical stress. Current sandbox EPERM was a distinct startup failure, not stress; current emulator had no unexpected failure.

33. Required Correction Scope — No implementation or harness correction justified yet. Next separately authorized step: capture an actual failing 20-request run with per-request server exception/transaction/candidate/poststate telemetry, preserving 55s timeout; only then choose runtime vs harness correction. No fix performed.

34. Diagnostic-Introduced Functional Diff — 0; 32 hashes exactly match snapshot. Only two diagnostic scripts, 17 diagnostic documents, and synthetic artifact/log files created.

35. Production Cloud Mutation Count — 0. All targets demo-actorology-step2f and 127.0.0.1 emulator ports. No IAM/App Check/deploy/real-data operation.

36. Migration Count — 0. Only disposable synthetic emulator users/records.

37. Independent Audit Status — REMAINS BLOCKED.

38. Local Acceptance Status — BLOCKED.

39. Commit Eligibility — NOT ELIGIBLE; index empty and no commit.

40. Deployment/Activation Eligibility — NO.

SCOPED 20-REQUEST STRESS ROOT CAUSE UNRESOLVED

RUNTIME CORRECTION NOT REQUIRED

HARNESS CORRECTION NOT REQUIRED

DAILY CHECK CORRECTED INDEPENDENT AUDIT REMAINS BLOCKED

LOCAL IMPLEMENTATION COMMIT NOT ELIGIBLE

DEPLOYMENT / ACTIVATION ELIGIBILITY = NO

