# P1–P12 proof obligations

| Property | Model verdict | Scope |
|---|---|---|
| P1 <=12/window | PARTIAL | Sequential V1 and one isolated create-only generation pass; cross-generation V2 unproved. |
| P2 20 simultaneous <=12 | PARTIAL | Atomic Set abstraction passes; real Firestore scheduling/failure unproved. |
| P3 100 simultaneous <=12 | PARTIAL | Same limitation as P2. |
| P4 every 429 policy-justified | UNPROVEN | Distributed lock and authoritative window not specified. |
| P5 infrastructure error not 429 | PASS_MODEL_ONLY | Model distinguishes `INTERNAL_FAILURE`; adapter contract unproved. |
| P6 retries match V1 | UNPROVEN | Conditional authority-dependent behavior, not a single decision. |
| P7 unknown outcome no double charge | UNPROVEN | No stable ordinary logical request identity. |
| P8 actor isolation | PASS_MODEL_ONLY | Actor namespace in abstract slot key. |
| P9 rollover isolation | UNPROVEN | First-anchor election, lock crossover. |
| P10 lock expiry deterministic | PARTIAL | V1 single serialized transition passes; distributed race unproved. |
| P11 V1/V2 no double quota | UNPROVEN | Residual state and old-writer fence absent. |
| P12 mixed rollout barrier | UNPROVEN | Operational propagation and rollback contract absent. |

`PARTIAL` and `PASS_MODEL_ONLY` do not count as architecture acceptance. Full proof requires executable storage adapter/operation contract plus emulator adversarial tests in a separately approved implementation gate. No randomized simulation can substitute for missing semantics.

Follow-up: fixed-generation P1/P2/P3 now have an exhaustive occupancy-transition induction, plus 70 interleaved schedules; these remain partial relative to the complete architecture. P7 same-invocation unknown-create reconciliation passes the owner/slot abstraction, but lock/generation unknown outcomes and cross-HTTP policy remain open. P11 has a concrete 24-admission counterexample for independent V1/V2 budgets. P12's 16-row abstract predicate table passes, while real propagation/fencing is still unproved. Architecture-level proof must define complete operations before testing a runtime adapter; future emulator verification does not replace model correctness.
