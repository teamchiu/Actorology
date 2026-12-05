# V1 abstract state machine

State per authenticated actor: `(windowStart?: ms, count?: integer, lockedUntil?: ms, authorityExistsForActorProductionKstDate: boolean)`. The last component belongs to Daily Check authority, not limiter storage. No persisted request-level idempotency state exists. Request carries a server-captured time `t` and an authenticated production context.

Atomic `REQUEST(t)` or `RETRY_SAME_REQUEST(t)` after valid authority precheck: if authority exists, output `REUSE_EXISTING` and do not touch limiter. Otherwise, infrastructure failure outputs `INTERNAL_FAILURE` (commit status may be unknown); if `lockedUntil > t`, output `RATE_LIMIT_429` with no write. Else compute `expired=(t-windowStart >= 3600000)` using missing `windowStart=t`. Set `(windowStart,count)=(t,1)` if expired, otherwise `(oldStart,oldCount+1)`. If resulting count>12, set `lockedUntil=t+900000`, output `RATE_LIMIT_429`; otherwise set lock 0, output `ADMIT`. A successful limiter admission is not a successful Daily Check authority write.

`WINDOW_EXPIRES` and `LOCK_EXPIRES` are derived clock observations, not eager mutations. `HTTP_RESPONSE_LOST` changes no server state and hides the prior output from client. `REQUEST_AFTER_EXISTING_DAILY_CHECK` outputs `REUSE_EXISTING`. `CONCURRENT_REQUESTS` is a set of atomic transitions whose order must be specified by a linearization contract. For a chosen serial order and captured times, transitions are deterministic. Current distributed execution does not guarantee successful serialization or an ordering by captured times; ABORTED is `INTERNAL_FAILURE`, never a synthetic 429.

Executable design-only abstraction: `scripts/daily-check-rate-limiter-semantics-model.mjs`. This model is not runtime-imported and is not a Firestore concurrency proof.
