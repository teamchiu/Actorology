# Product decisions frozen for this proof gate

Source: Product Owner attachment `720549ad-af5b-4ea2-af11-49500d2914d1`, received 2026-09-30. This local reproduction does not register a Manifest authority or grant implementation/deployment permission.

| Decision | Frozen contract |
|---|---|
| PO-RL-001 | Count HTTP attempts. One committed admission is not refunded by downstream failure or response loss. New HTTP retry is a new server attempt and may charge again before authority. Exact existing authority bypasses limiter. One invocation must never own more than one permit after unknown commit. |
| PO-RL-002 | Authenticated actor globally across productions. First admitted attempt anchors 60m. At most 12 admissions. Request 13 rejects and establishes 15m lock. Active lock rejects without extension, including after window expiry. Exhausted active window remains rejected after lock expiry and can establish the next lock cycle. New generation only after window expired and no active lock. |
| PO-RL-003 | One immutable server attemptTime per invocation, reused for all protocol decisions/retries. Window and lock intervals are half-open, with inclusive start and exclusive expiry. Client time never authoritative. Daily Check KST date is separate. |
| PO-RL-004 | First Pilot activation only; target live V1 state must be read-only verified as 0 in a later gate. Nonzero means STOP and separate migration governance. No live migration in this correction. |

Prior retry, clock-policy and initial-Pilot migration ambiguities are CLOSED as policy questions. The sequential policy is coherent. Distributed representation/linearization failures are protocol blockers, not permission to change these decisions.
