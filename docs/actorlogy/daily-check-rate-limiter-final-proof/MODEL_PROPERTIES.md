# RL2-P01–P15 disposition

| Property | Disposition | Evidence |
|---|---|---|
| P01 max <=12 | PASS_MODEL_SCOPED | Every fixed-generation occupancy transition preserves finite slot cap |
| P02 healthy 20-way 12/8 | FAIL_MODEL | Same-time passes; reversed distinct captured times yield 1 admission/19 protocol dead ends |
| P03 healthy 100-way 12/88 | FAIL_MODEL | Same-time passes; reversed distinct captured times yield 1 admission/99 dead ends |
| P04 one invocation <=1 slot | PASS_MODEL_SCOPED | Pending-slot reconciliation before any further probe |
| P05 new HTTP retry before authority | PASS_MODEL | New attempt may charge; no refund |
| P06 retry after authority | PASS_MODEL / source trace | Exact existing precheck before limiter |
| P07 infra error !=429 | PASS_MODEL_SCOPED | All injected unavailable reads/writes stay server failure |
| P08 actor isolation | PASS_MODEL_SCOPED | Independent actor maps and slot identities |
| P09 client cannot choose slot | PASS_MODEL_SCOPED | Only server ID feeds probe; no client slot input |
| P10 old generation cannot grant current admission | UNPROVEN | Missing lifecycle fence; cached historical-attempt handling not specified |
| P11 active lock dominates expired window | FAIL_MODEL | Sequential truth table passes, independent late-lock/rollover variant fails |
| P12 expired lock/exhausted active window rejects | PASS_MODEL_SCOPED | Exact expiry creates next cycle and rejects |
| P13 new generation only when allowed | FAIL_MODEL | Independent lifecycle election admits before a late old lock is resolved |
| P14 lost create ACK no double charge | PASS_MODEL_SCOPED | Same-slot owner reconciliation; no blind next probe |
| P15 rejected path no Canonical | PASS_ROUTE_ORDER_ONLY | Actual source ordering verified, runtime not altered |

All 15 must PASS_MODEL for selection. Scoped/local proofs and source-order evidence do not erase failed or missing full-protocol properties. **All-properties result: FAIL; selected architecture NONE.** Decisions remain frozen; no old policy ambiguity is reopened.
