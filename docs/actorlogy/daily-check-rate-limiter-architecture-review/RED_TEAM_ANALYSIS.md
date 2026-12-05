# Adversarial review of conditional permit-slot candidate

No row below is a passed implementation test. It is a design attack against the **unselected** candidate.

| Case | Potential break | Required closure / current status |
| --- | --- | --- |
| 20 simultaneous same actor | slot collision, anchor-init race, lock-transition race | exact 12/8 limiter-only and no 500 in ≥10 emulator runs; UNPROVEN |
| 100 simultaneous same actor | retries/collision can exceed 30s or starve | deterministic bounded probing and budget proof; UNPROVEN |
| 20 different actors | actor-hash mixup/shared coordinator | actor-key isolation tests; model appears separable, UNTESTED |
| Same request retry | second slot charged | stable authenticated logical key absent; OPEN |
| Client timeout then retry | permit committed but authority unknown | reconcile permit/authority/candidate; OPEN |
| Multiple Functions instances | process-local locks useless | Firestore/server-wide linearization required; OPEN |
| 12→13 crossing | two contenders each believe permit available | create-only slot exclusivity can cap admissions in one generation; full lock transition OPEN |
| Lock expiry | first post-lock reject must relock, later locked rejects cannot extend | conflict-safe single-winner cycle; OPEN |
| Window expiry | new generation may open while old lock still active | old-lock precedence; OPEN |
| Clock boundary/skew | captured `Date.now()` can predate commit | formal server-time ordering decision; OPEN |
| Existing Daily Check | must return before limiter | preserve exact scoped/legacy lookup; candidate must not alter it |
| Two productions, one actor/date | shared actor budget, distinct authority docs | scope permit actor-wide, do not confuse record identities |
| Malicious capability | client toggles V2 or skips limiter | feature mode server-owned; deny; OPEN test |
| Malicious request ID reuse | bypasses charge for distinct submission | actor/project/date/logical-request binding; OPEN |
| One transient Firestore failure | lost permit vs lost response ambiguity | bounded reconcile/fail-safe, never arbitrary 429; OPEN |
| Permit commit, HTTP response lost | duplicate charge or permanent starvation | request-level idempotency or explicit V1-preserving disposition; OPEN |
| V1/V2 mixed deployment | up to two independent budgets | single-writer propagation barrier; OPEN |

Because lock/window/idempotency/cutover attacks remain open, selecting the candidate as implementation-ready would violate the frozen policy. No correction is implemented or approved here.
