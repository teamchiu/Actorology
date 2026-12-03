# Decision matrix — non-negotiable gates

`?` means unproved, not PASS. Historical 55s timeout remains outside this matrix.

| Criterion | Shared V1 transaction | Permit slots | Dedicated atomic service |
|---|---|---|---|
| Strict current V1 semantics | Yes in successful serial operations | ? lock/window | ? port contract |
| No hot write doc | No | Single-generation yes | Possible |
| Exact lockout | Yes in successful serial operations | ? | ? |
| Retry-safe / unknown outcome | Conditional/No | ? | ? |
| Window rollover | Current code, subject to clock/races | ? | ? |
| V1→V2 / mixed server safe | N/A if unchanged | ? | ? |
| 20 / 100 real concurrency | Reproduced code-10 failure | Model only | Not tested |
| Firestore-only | Yes | Candidate yes | No |
| Operational complexity | Low but failing contention | High | High + external service |

Atomic increment and sharded counter do not automatically give strict admission+15m lock; append-only events need a strict admission decision. Retry tuning, timeout increase, and concurrency reduction can mask symptoms without removing the single hot document. No option passes all criteria.
