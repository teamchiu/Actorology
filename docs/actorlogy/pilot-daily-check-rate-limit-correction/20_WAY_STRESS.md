# Actual HTTP concurrency evidence

Command: `node scripts/pilot-daily-check-rate-limit-run.mjs SCOPED_DC2`.

Environment: demo-actorology-step2f, localhost Functions 15001 / Firestore 18080 / Auth 19099. Current Functions source is compiled unchanged except the approved mode integration. Explicit server mode PILOT_IDEMPOTENT_ONLY; explicit SCOPED_DC2 test storage mode. Existing explicit demo-only App Check bypass and Canonical fixture are used, not production activation or Hosted App Check acceptance.

All callers in each run share actor + production + server-authoritative KST date and the identical Canonical fixture. Every run has a fresh synthetic actor and no prior authoritative/candidate/limiter documents. Requests are dispatched together using Promise.all; concurrency is not reduced. No HTTP response mocking or limiter-removal instrumentation is used.

| Run | Actual HTTP distribution | 500 | Timeout | Authority | Candidate | Candidate-only |
|---|---|---|---|---|---|---|
| 1 | 20 × 200 | 0 | 0 | 1 | 1 | 0 |
| 2 | 20 × 200 | 0 | 0 | 1 | 1 | 0 |
| 3 | 20 × 200 | 0 | 0 | 1 | 1 | 0 |
| 4 | 20 × 200 | 0 | 0 | 1 | 1 | 0 |
| 5 | 20 × 200 | 0 | 0 | 1 | 1 | 0 |
| 6 | 20 × 200 | 0 | 0 | 1 | 1 | 0 |
| 7 | 20 × 200 | 0 | 0 | 1 | 1 | 0 |
| 8 | 20 × 200 | 0 | 0 | 1 | 1 | 0 |
| 9 | 20 × 200 | 0 | 0 | 1 | 1 | 0 |
| 10 | 20 × 200 | 0 | 0 | 1 | 1 | 0 |

All responses match the authenticated actor, requested production, current server date and metrics date. Authoritative creation precedes or equals candidate creation in every run. There are no new daily_check_actor limiter documents. Stored Morning values are preserved. Exact-record retry compares document data and updateTime and proves no destructive rewrite; a separately seeded exhausted limiter sentinel is unchanged and cannot block Pilot submission.

100-way robustness: actual 100 × 200, 500=0, timeout=0, authoritative=1, candidate=1, candidate-only=0. This is diagnostic robustness, not a replacement for mandatory 10 × 20 acceptance or a production load SLA.

20 different actors: concurrent HTTP requests, each HTTP 200 and own exact identity; each authority=1, candidate=1. Different-production checks are mode-specific: SCOPED_DC2/ROLLING_COMPAT create separate records without rewriting A; LEGACY_COMPAT retains the frozen safe conflict rejection, never returns A as B. It does not gain unauthorized production-scoped storage activation.

Full per-request ordinals, elapsed milliseconds and error codes (no request answers or tokens) are in `artifacts/pilot-daily-check-rate-limit-correction/scoped_dc2-emulator.json`. Functions logs retain existing privacy-safe audit signals. The client deadline remains 55000 ms, integration test deadline 60000 ms; Functions timeoutSeconds=30, concurrency=20, maxInstances=20. No acceptance timeout was increased.

HISTORICAL 55S CLIENT TIMEOUT = UNRESOLVED HISTORICAL CAUSE. New accepted Pilot runs have zero timeout; no retrospective explanation is asserted.
