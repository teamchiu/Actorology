# Lockout as a separate state machine

V1 lock is not equivalent to a simple exhausted-permit set. When twelve admissions are exhausted, the 13th request writes `lockedUntil=now+15m` and returns 429. Locked requests return 429 without write or extension. If an attempt arrives after lock expiry but before window expiry, it writes another lock and increments count. Importantly, a lock created near the 60-minute boundary can remain active beyond that boundary because lock check occurs first.

Conditional permit-slot candidate would need a separate actor/window lock state that (a) is not written on every admitted request, (b) establishes one lock on first exhaustion, (c) does not extend for attempts during lock, (d) re-establishes at the next post-expiry rejection within the old window, and (e) blocks new-generation admission while old lock remains active. An immutable lock event per cycle or a conditional update of one lock document is plausible; neither has a proven race-free rollover protocol. Reading a hot lock document inside every pessimistic transaction could itself recreate contention. A nontransactional read requires proof against a concurrent lock transition.

Do not remove 15-minute lock as “redundant.” It is observable at the hour boundary. Counterexample: first admission at minute 0, 12th by minute 58, 13th at minute 59 creates lock until minute 74. At minute 61 V1 still returns 429. A slot generation that resets at minute 60 without the lock would incorrectly admit.

Product Owner disposition needed: must the replacement preserve exact `lockedUntil`/count internals, or only 429/admission timing? No removal, simplification, or late-window behavioral change is authorized in this review.
