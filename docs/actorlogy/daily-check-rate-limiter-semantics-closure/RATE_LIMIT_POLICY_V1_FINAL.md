# RATE_LIMIT_POLICY_V1 — current code, not a new policy

Source: `functions/src/rateLimit.ts` (`DAILY_CHECK_RATE_LIMIT`, `assertRateLimit`), `functions/src/routes/me.ts` (`POST /me/daily-check`), `functions/src/middleware.ts`, `src/services/checkinSubmission.ts`. This document does not authorize implementation.

| Aspect | Observed rule |
|---|---|
| Identity | Authenticated actor UID under scope `daily_check_actor`; SHA-256(scope:UID) truncated to 40 hex characters; one `_rate_limits` document per actor, across productions. |
| Window | First charged request anchors `windowStart` to that invocation's `Date.now()`; 3,600,000 ms, not rolling or wall-clock bucket. `now-windowStart >= windowMs` resets on a request, only after active-lock check. |
| Counter | Missing/invalid numeric count reads as 0; first charge 1; each unlocked same-window attempt increments, including threshold and later re-locking attempts. Active-lock attempts do not write. Expired window resets count to 1. |
| Threshold | Maximum 12 admitted fresh misses; the 13th writes count=13 and 15-minute lock, then returns 429. |
| Lock | `lockedUntil=now+900000` on every unlocked over-threshold attempt. `lockedUntil > now` returns 429 without write/extension. At exact expiry, if old window remains, request increments and re-locks; active lock can outlive the window. |
| Existing | Scoped/legacy authority lookup occurs before limiter. A found valid existing record returns without charge. A concurrent early miss can be charged and later find existing in authority transaction; no refund. |
| Clock | Server `Date.now()` captured once before transaction, reused on Firestore transaction retries. `updatedAt` is Firestore server timestamp but does not control admission. Out-of-order transaction commits can use older captured times. |
| Failure | Firestore transaction failure does not become 429; application error middleware returns sanitized server failure. A lost response leaves outcome unknown to client. No request-level limiter key exists. |

An incidental 2% post-transaction pruning attempt is best-effort and not a policy transition; no correctness proof may rely on it. Current code must remain unchanged.
