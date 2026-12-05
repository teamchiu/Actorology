# Lockout alternatives

V1 lock transition: only an unlocked over-threshold attempt writes `lockedUntil=t+15m` and rejects; active-lock attempts reject without extension; post-expiry same-window attempts re-lock. A lock can block after window expiry.

| Candidate | Finding |
|---|---|
| A. Actor lock document | Could serialize threshold creation, but a read/check on each admission may recreate a shared contention point; atomic relation to permit claims unproved. |
| B. Immutable threshold/lock event | Create-only first-writer-wins may avoid write storm, but loser read-back, renewal epoch, and ordering at expiry/window crossover unproved. |
| C. Derive from full permit set timestamps | Full set alone cannot determine time of 13th rejected attempt, which starts V1 lock; rejected attempts after expiry can renew it. |
| D. Dedicated atomic service | May solve coordination but introduces external dependency/authorization and still needs exact V1/rollout contract. |

If 20 or 100 exhausted requests concurrently attempt a lock, a successful design needs one durable winner and safe loser observation without every request contending on a transaction-wrapped shared doc. The current model has no proven protocol. **LOCKOUT MODEL BLOCKED**.
