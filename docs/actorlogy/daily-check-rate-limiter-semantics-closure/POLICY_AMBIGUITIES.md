# Policy ambiguity register

| Point | Classification | Evidence / decision |
|---|---|---|
| Actor-wide identity, anchored 60-minute window, 12 admissions | EXPLICIT_IN_CODE | `DAILY_CHECK_RATE_LIMIT`, `assertRateLimit('daily_check_actor', actorId, ...)`. |
| 13th charges count 13, starts lock, then 429 | EXPLICIT_IN_CODE | `nextCount > maxRequests` writes before throwing. |
| Exact `lockedUntil > now`; lock checked before window | EXPLICIT_IN_CODE | Branch order in `assertRateLimit`. |
| Existing authority bypass, concurrent miss not refunded | IMPLICIT_BUT_DETERMINISTIC | Route's pre-read, then limiter, then authority transaction. |
| Whether logical retry SHOULD consume another permit when authority absent | AMBIGUOUS_REQUIRES_PRODUCT_DECISION | Current call consumes again; desired future invariant is not approved. |
| Whether internal count byte-equivalence (13,14,...) is required or only observable admit/429 timing | AMBIGUOUS_REQUIRES_PRODUCT_DECISION | Necessary for lock architecture selection. |
| Pre-transaction clock capture and commit-order inversion as intended policy | ACCIDENTAL_IMPLEMENTATION_ARTIFACT | `Date.now()` precedes transaction; no total-order clock contract. |
| 2% pruning and swallowed error | ACCIDENTAL_IMPLEMENTATION_ARTIFACT | Not a reliable policy event. |
| Concurrent failures/500 under actor-document contention | ACCIDENTAL_IMPLEMENTATION_ARTIFACT | Prior isolated emulator evidence; not quota state. |

Product Owner decisions required: retry double-charge versus authenticated logical-request dedupe; exact versus observable lock/count compatibility; clock/linearization authority; allowable V1→V2 operational cutover. No decision is inferred from this model.

The follow-up review narrows the retry question: storage-RPC retry inside the same invocation can bind to existing server requestId; only deduplicating *new HTTP invocations* changes V1 charging. The recommended next-gate choice is to retain observed HTTP charging. A clock choice must explicitly address the recorded commit-order inversion witness. Counter/count compatibility should also specify whether current nonfinite or malformed state is outside the intended policy domain; the finite-state model does not claim JavaScript nonfinite-number equivalence.
