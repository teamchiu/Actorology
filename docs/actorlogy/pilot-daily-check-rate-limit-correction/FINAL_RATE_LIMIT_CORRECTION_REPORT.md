# Actor Pilot Daily Check rate-limiter correction — final local report

Current task authority: Product Owner's ACTOR PILOT RELEASE BLOCKER 01 attachment. Completed 2026-10-01. Local synthetic implementation/verification only; no real actor data or cloud access. The governance/security/synthetic-E2E skills constrained the patch to a server-owned route condition and separated actual emulator evidence from mock probes and deployment authority.

1. **Branch/HEAD** — `fix/daily-check-encryption-key-init-race-v0.1`; `f39312e9487a78bc9e785c6dd564a31731c585d2`, unchanged. Unrelated preexisting dirty work preserved.
2. **Server Rate Limit Mode** — `ACTOROLOGY_DAILY_CHECK_RATE_LIMIT_MODE`: LEGACY_TRANSACTIONAL / PILOT_IDEMPOTENT_ONLY. Pilot skips only the existing daily_check_actor attempt-limiter call.
3. **Safe Default** — Missing/invalid/whitespace/case mismatch → LEGACY_TRANSACTIONAL. No repo environment configuration was changed or activated.
4. **Client Control Check** — Resolver reads only server environment. No payload/header/capability selects it. Unit spoof tests and actual HTTP server-mode/storage-hint tests PASS.
5. **Auth Gate** — Unchanged Firebase Auth middleware. Actual unauthenticated HTTP → 401, authority/candidate 0 in all three test storage modes.
6. **Approval Gate** — Unchanged actor role/approved status; actual pending/non-actor HTTP → 403, downstream 0.
7. **Membership Gate** — Unchanged requested-production membership; actual denied HTTP → 403, downstream 0.
8. **Consent Gate** — Unchanged current server consent validation; actual revoked consent → 403, downstream 0.
9. **Morning Validation** — Existing ten-question intake contract and validator hash unchanged. Malformed Morning remains 422 before writes/candidate, including retry path.
10. **Existing Record Short-Circuit** — Unchanged exact-identity decision before limiter; stored data/updateTime remain immutable on retry. Legacy-mode existing reuse also remains unchanged.
11. **Authoritative Ordering** — Auth/App Check middleware → actor approval → membership → consent → Morning validation/server date → exact existing lookup → conditional legacy limiter → authoritative write/reuse, unchanged except the conditional limiter.
12. **Canonical Ordering** — Candidate only after successful authoritative lookup or transaction commit. Unit event-order and actual createTime checks PASS. Candidate uses the existing explicit demo-only fixture, not production Canonical activation.
13. **Single Submission** — Actual Morning HTTP 200; exact retry existing=true; authority=1/candidate=1, exhausted limiter sentinel unchanged in Pilot.
14. **20-Way Run Count** — 10 clean SCOPED_DC2 runs with fresh synthetic actors, 20 simultaneous HTTP requests/run; additionally one 20-way run in each rolling/legacy mode.
15. **20-Way HTTP Distribution** — Mandatory runs 1–10 each 20×200, aggregate 200×200. Actual distribution, not a claim about scheduling-dependent existing/new counts.
16. **20-Way 500 Count** — 0 in mandatory accepted Pilot stress runs.
17. **20-Way Timeout Count** — 0 timeout and 0 transport failure; no deadline increased.
18. **Authoritative Record Counts** — Exactly 1/run; stored authenticated actor, requested production, server KST date and Morning values verified.
19. **Canonical Candidate Counts** — Exactly 1/run; existing idempotency and immutable record semantics preserved.
20. **Candidate-Only Check** — 0; authoritative timestamp precedes/equal candidate; negative security/Morning cases create neither.
21. **100-Way Robustness** — Actual 100×200, 500/timeout 0, authority=1/candidate=1, no corruption. Diagnostic only, not production capacity certification. Intentionally skipped in the other two storage runs.
22. **Different-Actor Control** — 20 concurrent distinct actors: all 200, each exact own identity and authority=1/candidate=1, tested in all three modes.
23. **Different-Production Control** — Scoped/rolling: A and B separate, no rewrite; legacy-compatible: existing safe 422 conflict, no A-as-B response or hidden scoped activation.
24. **LEGACY_COMPAT** — New Pilot suite 12 PASS / 1 SKIP; existing actual compatibility suite 5 PASS. Default storage behavior unchanged.
25. **ROLLING_COMPAT** — New Pilot suite 12 PASS / 1 SKIP; existing actual rolling suite 6 PASS, including old/new-client serialization.
26. **SCOPED_DC2** — New Pilot suite 22 PASS / 0 SKIP. Existing nonstress scoped suite with LEGACY_TRANSACTIONAL: 12 PASS / 2 concurrent HTTP cases excluded, not claimed fixed. Existing direct 20-transaction convergence and privacy Rules assertions actually ran.
27. **Stale Client Guard** — Actual scoped/rolling stale-client retry remains 503 CLIENT_UPGRADE_REQUIRED and does not create a legacy duplicate; legacy-compatible reuse follows its existing allowed matrix.
28. **Cold-Offline Regression** — Existing 17 browser cases PASS, zero skipped/flaky, same original deadlines/workers. Only disposable output paths relocated; previous cold evidence/code untouched.
29. **Offline Sync Regression** — Actual pending reconnect, ordinary offline reload, partial/pending cold restore, fresh server authorization, real POST identity and ACK completion PASS. Four negative HTTP responses are explicitly SYNTHETIC_MOCK, not backend stress evidence. Obsolete six-question legacy browser UI harness was not represented as current Morning acceptance.
30. **Unauthorized Request** — Actual 401 / downstream 0; no anonymous Pilot path.
31. **Membership Denial** — Actual 403 / downstream 0; cold reconnect revocation preflight makes POST=0 and retains encrypted answers.
32. **Consent Denial** — Actual 403 / downstream 0; cold reconnect consent revocation also retains answers without false completion.
33. **Malformed Morning** — Actual 422 / downstream 0; focused normalization and separate existing Morning integration 6 PASS.
34. **App Check Boundary** — Existing middleware/config unchanged. Local emulator bypass remains guarded; correction does not replace App Check or establish Hosted E2E/cloud enforcement readiness.
35. **Timeout/Concurrency Drift** — 0: Functions timeoutSeconds=30, concurrency=20, maxInstances=20; HTTP deadline=55000 ms, integration=60000 ms, browser=90000 ms, workers/retries unchanged. No limiter/transaction retry-policy rewrite or concurrency reduction.
36. **Focused Tests** — New 21 resolver/route UNIT tests PASS; expanded focused run 154 PASS / 15 files, covering Morning/identity/response/storage/encryption/offline/actor UX. Mocks are clearly separated from actual HTTP evidence.
37. **Full Unit Tests** — Final run 484 PASS / 89 SKIP; 54 passing +11 skipped files, 573 tests. SKIP != PASS. Dedicated emulator/browser coverage comes from their separate runs.
38. **Rules Tests** — Dedicated canonical-deny emulator suite 7 PASS; existing scoped/compatibility Rules cases also PASS. Rules hash unchanged, no privilege expansion.
39. **Lint** — PASS, final zero errors/warnings. One earlier unused evidence-projection variable was corrected in the new test only.
40. **Build** — PASS, production TypeScript/Vite/PWA; 25 precache entries /1296.88 KiB. Existing Browserslist-age, plugin-timing and emulator dependency-version advisories retained; dependencies not upgraded.
41. **Functions TypeScript** — `--noEmit` PASS; every disposable emulator build PASS. Existing functions/lib generated files not overwritten.
42. **git diff --check** — PASS. LF/CRLF notices are informational; staged paths=0.
43. **Privacy Drift** — No new client data, API exposure, logging event, token persistence or health payload log. New bootstrap/queue/client implementation untouched. Mode/timings evidence is synthetic-only.
44. **Protected File Drift** — PASS. Initial live task hash audit: 664 existing files, only approved route changed. Durable reproducible audit rechecks 440 saved cold-offline final after-pins plus .env.example: zero unauthorized mismatches. Inverse exact narrow route patch matches its pre-correction hash. Limiter/science/identity/storage/Morning/consent/Rules/App Check/Functions resource settings/crypto/Manifest/packages/config/generated sources remain unchanged.
45. **Files Changed** — One existing runtime file (`functions/src/routes/me.ts`), one new resolver, two new unit files, two new integration/config files and three new local harness/audit scripts; six requested docs and synthetic artifacts. Exact paths below. Existing unrelated dirty state retained.
46. **Historical 55s Timeout Status** — UNRESOLVED HISTORICAL CAUSE. Original gRPC code-10 same-actor limiter diagnosis remains historically valid; legacy mode is not represented as repaired by Pilot bypass.
47. **Pilot Rate-Limiter Verdict** — PASS for authorized local closed-Pilot mode correction. No generic distributed limiter, timeout workaround or global removal.
48. **Independent Acceptance Eligibility** — Eligible for independent local final acceptance only. INDEPENDENT FINAL ACCEPTANCE = NOT YET RUN.
49. **Commit Eligibility** — No stage/commit performed; forbidden by this sprint. HEAD unchanged, no implied future commit approval.
50. **Deployment Eligibility** — NO. Future configuration verification, independent acceptance, Hosted App Check and all separate Pilot/production release approvals still required. Support delivery remains separate.

## Actual commands and evidence

- `npm.cmd test -- --maxWorkers=2 src/__tests__/dailyCheckRateLimitMode.test.ts src/__tests__/dailyCheckPilotRoute.test.ts` — 21 PASS.
- `npm.cmd test -- --maxWorkers=2 src/__tests__/dailyCheckRateLimitMode.test.ts src/__tests__/dailyCheckPilotRoute.test.ts src/__tests__/morningIntake.test.ts src/__tests__/morningCheckClient.test.tsx src/__tests__/morningDraftState.test.ts src/__tests__/dailyCheckIdentity.test.ts src/__tests__/dailyCheckStorageMode.test.ts src/__tests__/dailyCheckResponseIdentity.test.ts src/__tests__/dailyCheckOnlineIdentity.test.tsx src/__tests__/dailyCheckLookup.test.ts src/__tests__/dailyCheckDirectWriteGuard.test.ts src/__tests__/actorOfflineBootstrap.test.ts src/__tests__/encryptedQueueKeySafety.test.ts src/__tests__/actorPilotUx.test.tsx src/__tests__/secure.test.ts` — 154 PASS.
- `node scripts/pilot-daily-check-rate-limit-run.mjs SCOPED_DC2` — 22 PASS, actual HTTP stress/control/security cases.
- `node scripts/pilot-daily-check-rate-limit-run.mjs ROLLING_COMPAT` — 12 PASS /1 SKIP.
- `node scripts/pilot-daily-check-rate-limit-run.mjs LEGACY_COMPAT` — final 12 PASS /1 SKIP. Initial 11 PASS /1 FAIL /1 SKIP: new test wrongly expected409 instead of frozen422; only test expectation fixed, initial evidence retained.
- `node scripts/pilot-daily-check-rate-limit-regression.mjs cold` —17 PASS; `compat` —5 PASS; `rolling` —6 PASS; `scoped` —12 PASS /2 excluded; `rules` —7 PASS; `morning` —6 PASS.
- `npm.cmd test -- --maxWorkers=2` — final484 PASS /89 SKIP; `npm.cmd run lint` —PASS; `npm.cmd run build` —PASS.
- `node node_modules/typescript/bin/tsc --project functions/tsconfig.json --noEmit` —PASS.
- `node scripts/pilot-daily-check-rate-limit-audit.mjs` —PASS, reproducible440-file scope/inverse-patch pins; `git diff --check` —PASS; `git diff --cached --name-only` —empty; `git rev-parse HEAD` —unchanged.
- New harness scripts' `node --check` —PASS.

Actual emulator raw results/logs, browser JSON/screenshots, full unit/lint/build/diff logs, session metadata and hash audit are in `artifacts/pilot-daily-check-rate-limit-correction/`. Initial local sandbox EPERM starts occurred before test execution; they are execution-permission failures, not hidden functional PASS or historical timeout explanations. Negative corrupted-record regression fixtures intentionally emit500; normal Pilot20-way/100-way runs do not.

## Exact implementation/test/harness paths

- functions/src/routes/me.ts
- functions/src/dailyCheckRateLimitMode.ts
- src/__tests__/dailyCheckRateLimitMode.test.ts
- src/__tests__/dailyCheckPilotRoute.test.ts
- tests/pilot-daily-check-rate-limit.integration.test.ts
- tests/pilot-daily-check-rate-limit.vitest.config.ts
- scripts/pilot-daily-check-rate-limit-run.mjs
- scripts/pilot-daily-check-rate-limit-regression.mjs
- scripts/pilot-daily-check-rate-limit-audit.mjs

ACTOR PILOT DAILY CHECK RATE-LIMITER CORRECTION PASS

PILOT DAILY CHECK HOT-DOCUMENT LIMITER = REMOVED FROM PILOT PATH

SAFE DEFAULT LEGACY LIMITER = PRESERVED

20-WAY PILOT STRESS = PASS

DAILY CHECK DATA INTEGRITY = PASS

COLD-OFFLINE REGRESSION = PASS

HISTORICAL 55S CLIENT TIMEOUT = UNRESOLVED HISTORICAL CAUSE

SUPPORT DELIVERY = SEPARATE RELEASE BLOCKER

INDEPENDENT FINAL ACCEPTANCE = NOT YET RUN

PRODUCTION DEPLOYMENT NOT AUTHORIZED BY THIS SPRINT

No stage. No commit. No deploy.
