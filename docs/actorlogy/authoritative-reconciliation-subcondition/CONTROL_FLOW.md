# Authoritative reconciliation subcondition diagnostic

Scope: latest Product Owner instruction, local synthetic-only diagnosis. No Manifest/stage/commit/deployment authority.

Baseline: `fix/daily-check-encryption-key-init-race-v0.1`, HEAD `f39312e9487a78bc9e785c6dd564a31731c585d2`, staged files 0. Baseline hashes captured before this document and before diagnostic execution in the isolated diagnostic directory.

## Current frozen path

`functions/src/routes/me.ts`, POST `/me/daily-check`:

1. Global middleware authenticates and establishes requester profile/App Check outcome.
2. Route verifies approved actor, requested-production membership, service consent, questionnaire version and Morning answer schema.
3. Server obtains KST date through `localDateStr`; constructs the frozen `dailyCheckId(actorId, productionId, date)` scoped reference and `${actorId}_${date}` legacy reference.
4. Reads both references outside the transaction. `decideDailyCheckStorage` rejects incompatible/invalid authority or returns an exact existing record. Existing records bypass rate limiting and the authoritative transaction, then invoke Canonical after authority and return the stored record.
5. If no exact existing authority, `LEGACY_TRANSACTIONAL` alone invokes the unchanged rate limiter. Pilot mode skips that limiter, unchanged.
6. Builds current metrics. `reconcileDailyCheckContention` starts `db().runTransaction`. The transaction reads the same two references, runs the same storage decision and either reuses exact existing authority or creates only the selected authoritative reference.
7. On transaction exception, the current classifier accepts only direct structured `code` values `10`, `"10"`, `"ABORTED"`.
8. Eligible errors trigger one read of those same scoped/legacy references. The unchanged storage decision must return `existing`; answers and metrics must be objects, and Morning answers must normalize successfully.
9. Any absence, rejection, schema failure or read failure is concealed by rethrowing the original transaction error. There is no convergence reread in the current implementation.
10. Successful reconciliation is validated by the route, then Canonical is invoked strictly after authority. The existing HTTP response returns stored metrics and exact identity. Unhandled errors reach `setupErrorHandler` and default to sanitized HTTP500.

Relevant symbols: `reconcileDailyCheckContention` (`functions/src/dailyCheckContention.ts`); `decideDailyCheckStorage` (`functions/src/dailyCheckStorageMode.ts`); `selectDailyCheck` (`functions/src/dailyCheckIdentity.ts`); `setupErrorHandler` (`functions/src/middleware.ts`).

## Exact reproduction

Original test: `tests/pilot-daily-check-rate-limit.integration.test.ts`, `20 concurrent clean identity run %s`, `it.each` at lines 104–108. Request function: lines 53–67; postcondition/summary: lines 70–92.

Original request deadline: 55,000ms; original test/hook deadline: 60,000ms. Endpoint: demo-only `http://127.0.0.1:15001/demo-actorology-step2f/asia-northeast3/api/me/daily-check`. Mode: `SCOPED_DC2` / `PILOT_IDEMPOTENT_ONLY`. Fresh synthetic identity per run; 20 simultaneous HTTP requests via `Promise.all`.

Expected: 20×200, exact actor/production/server-date response, authoritative record exactly 1, Canonical candidate exactly 1, candidate-only false, authoritative creation time <= candidate creation time, no Pilot limiter document.

Diagnostic runner uses the unchanged test body and deadlines, filters only the original 20-way cases, and stops on the first failing case with `--bail=1` (maximum 10 runs). Temporary instrumentation is restricted to disposable compiled Functions code. It does not change successful transaction/reconciliation results or turn diagnostic observation reads into successful responses. NOT_FOUND observation reads are bounded by 10 seconds and remaining local request time; these are not a production retry policy.

No root-subcondition verdict is asserted before captured HTTP500 evidence.
