# Limiter control flow

`functions/src/routes/me.ts` authenticates, checks actor approval/project membership/consent, computes server KST date, and reads scoped/legacy records. An exact existing record returns before the limiter. A miss calls `assertRateLimit('daily_check_actor', actorId, DAILY_CHECK_RATE_LIMIT)` before answer normalization, history/health reads, authority transaction, Canonical candidate, and HTTP success.

`functions/src/rateLimit.ts` hashes scope+actor into one `_rate_limits` document. Each accepted request runs a Firestore transaction reading that same document and setting incremented count. With maxRequests=12, the 13th transaction writes count=13 and lockedUntil, commits, then `blocked` causes `TOO_MANY_REQUESTS`/429. Later locked requests read the lock and return 429 without another write. A transaction error can occur before that commit; a later response failure after a successful limiter commit could leave count=13 without a 429, so count alone cannot identify the missing response. The observed 13 count/7×429 historical case is not proof of a specific ordinal's fate.

The error handler maps unexpected Firestore exceptions to JSON 500. Canonical runs after Legacy success and catches its own internal failures. Existing-record short circuit and fresh-miss scheduling alter how many requests reach the limiter.
