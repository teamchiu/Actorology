# Strictness and selection blocker

For one immutable window generation, twelve create-only permit IDs can cap successful claims at 12, provided every admission **must** claim exactly one unused slot and failures cannot be treated as admissions. A server-chosen randomized/permuted first slot can spread initial collisions, then bounded probing checks all 12. However it does not by itself establish a globally authoritative first-request anchor, active 15-minute lock precedence, or exact transition across generations. Those states cannot be inferred solely from the twelve permits.

Counterexamples to premature selection:

1. Twelve slots are full at minute 59; the 13th request establishes lock until minute 74. A design that reopens fresh slots at minute 60 admits during a V1 lock and violates strict behavior.
2. Two instances concurrently see no current generation and create different first-request anchors unless one conflict-safe generation identity/linearization rule is specified. A single shared pointer transaction on every request merely recreates the hot document.
3. A permit create commits but its HTTP response is lost before authoritative write. A retry using a new slot can charge twice; using an unverified client-provided key to reuse the slot can let distinct submissions bypass the cap.
4. During mixed V1/V2 rollout, 12 V1 and 12 V2 admissions can coexist unless there is an explicit single-writer cutover or shared budget bridge.
5. A 100-way burst can converge on one preferred slot or rollover coordinator; bounded retries, 30-second headroom and starvation-free allocation remain untested.

An atomic increment does not return a linearized post-increment admission decision in the current API usage; reading after increment can observe others' increments, and threshold/reset/lock are not one conditional operation. Shard sum and append-only count have concurrent observe-then-create races. A dedicated service might solve this but is not an in-scope selected architecture.

Verdict: no candidate currently has a proof for full RATE_LIMIT_POLICY_V1, idempotency and transition. `RATE LIMITER SELECTED ARCHITECTURE = NONE`; the permit-slot model is a **conditional candidate**, not an approved implementation specification.
