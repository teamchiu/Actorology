# Synthetic red-team scenarios

| Scenario | Result |
|---|---|
| Same request retried 20 times | V1 can charge again while no authority exists; candidate idempotency unproved. |
| 100 distinct requests, 12 slots | Fixed-generation atomic model caps 12; full route/rollover unproved. |
| Malicious chosen IDs | Raw client IDs cannot own slot; any candidate accepting them is rejected. |
| Two productions, same actor | V1 shares one actor-wide limiter; per-production slot namespace would violate scope. |
| Clock/window/lock-boundary burst | V1 transition table deterministic after a chosen order; distributed order/election unproved. |
| Old V1 state present | Naive V2 ignores residual count/lock and can double quota: REJECT. |
| Mixed old/new servers | Simultaneous independent budgets can double quota: REJECT. |
| Restart or client timeout after claim | Unknown outcome needs authenticated stable claim; candidate unproved. |
| Firestore ALREADY_EXISTS | Probe other slots only after confirmed conflict; never treat as success for another owner. |
| Firestore UNAVAILABLE | Internal/unknown failure; not 429. |

No red-team PASS is claimed for full architecture. Counterexamples to naive V2 are selection blockers, not implementation bugs fixed here.

Machine-checked follow-up witnesses: commit-order inversion changes V1 boundary outcomes; blind retry after unknown create spends 12 permits while owned-slot reconciliation spends 1; naive clock bucket admits while V1 old lock still rejects; independent V1/V2 and unfenced generation budgets each admit 24. All-first-slot probing is exercised under both 20 and 100 contenders; the cap survives, but this says nothing about real service latency or starvation from infrastructure failure. Red-team rejection evidence is stronger; full architecture still does not pass.
