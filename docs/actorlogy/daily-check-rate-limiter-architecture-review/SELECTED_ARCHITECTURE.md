# Selection decision

`RATE LIMITER SELECTED ARCHITECTURE = NONE`.

Most promising **conditional candidate**: versioned, server-owned distributed create-only permit slots with a conflict-safe first-request window generation and separately modeled sparse lockout state. This could avoid writing a single actor counter for each accepted request and can make the within-generation 12-admission cap structural. It is not frozen for implementation.

Selection is blocked because no specified protocol currently proves all of RATE_LIMIT_POLICY_V1 at the 60-minute/15-minute overlap, stable retry admission, all-instance cutover from existing V1 documents, and bounded 20/100-way latency. The current client has no stable ordinary Daily Check request key; adding one is a public-contract change unless separately authorized. Randomized slot choice alone is not a proof of absence of contention or starvation. A shared transactional generation/lock read on every request would recreate the original failure mode.

Why not another option: A retains proven hot-doc contention; B lacks conditional post-increment admission and still hot-writes; C's shard sum is not an atomic reservation; E's count/create race over-admits; F introduces unapproved operational infrastructure. Timeout increase, global concurrency reduction, blanket ABORTED→429 and blind retry are symptom masking.

Prerequisites to reopen selection: Product Owner decisions on clock/lock observables and idempotency; a precise generation+lock+permit state machine with linearization points and fail-safe error outcomes; mixed-version/rollback plan; bounded-cost and retention design; model-check or exhaustive interleaving analysis; then local emulator evidence. No implementation eligibility follows from this document.

Proposed error taxonomy for that later specification: `RATE_LIMIT_EXCEEDED` and `RATE_LIMIT_LOCKED` mean a proven policy rejection and map to 429; `RATE_LIMIT_INTERNAL_CONTENTION` means admission outcome not proven and must **not** be mapped blindly to 429; Firestore unavailable/deadline/corruption remains sanitized 5xx with zero health payload in logs. An unknown write outcome requires read-back/reconciliation before either admitting or claiming a policy rejection. These are proposed internal labels only, not a new public response contract.
