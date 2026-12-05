# Implementation contract — NOT FROZEN

Selected architecture is NONE; no runtime implementation allowlist or executable interface is issued. The frozen product decisions are prerequisites, not implementation authorization.

After a passing final protocol proof, an anticipated narrow review may include:

- `functions/src/dailyCheckRateLimitV2.ts` (new isolated helper; tentative name);
- `functions/src/routes/me.ts` (Daily Check limiter invocation only if the interface changes);
- `functions/src/rateLimit.ts` (only if the old helper dispatch must change; email/health/growth behavior frozen);
- `functions/src/types.ts` (server-only types if necessary);
- focused unit/model and `tests/daily-check-rate-limit-v2.integration.test.ts` emulator stress fixtures (tentative paths).

Required helper responsibilities: stable server context; atomic generation/first-permit election; same-slot unknown-outcome reconciliation; authoritative lock-cycle election; fenced rollover and old-attempt handling. Exact schema, paths, symbols, lifecycle operation preconditions and activation mechanism are deferred until proof succeeds. No logical-submission idempotency or live V1 migration is included.

Expected untouched: Daily Check document identity/storage modes, Canonical architecture, encrypted queue, App Check, Growth Mission, Rules, timeout/concurrency, dependencies. No cleanup required for correctness. No initial Pilot activation without verified V1 count=0 and a separate authority.
