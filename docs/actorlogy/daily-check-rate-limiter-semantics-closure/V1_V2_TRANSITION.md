# V1→V2 transition options

| Option | Evaluation |
|---|---|
| T1: drain all V1 writers, wait for residual V1 expiry, then activate V2 | A possible safety concept, not a proven no-downtime plan. With bounded clock skew and *no new V1 writes*, each V1 window ends within 60m after last V1 call and each lock within 15m. Thus 60m after the latest possible captured V1 time is a lower conservative bound for ordinary state, plus a verified skew/propagation margin. If traffic continues through V1 during waiting, the horizon moves. A global hold or actor-by-actor bridge requires separate authorization and behavior proof. |
| T2: V2 reads residual V1, writes only V2 | A read can race with old V1 writers; two independent budgets can admit >12. Needs atomic handoff or fenced writers. |
| T3: versioned effectiveAt | Insufficient by itself: existing V1 count/lock and mixed instances remain. Requires propagation barrier, old writer fencing and exact state carryover or quiescence. |
| T4: per-actor transition marker | Plausible only after all old servers drained; marker election must atomically bind residual V1 state and new generation. Unproved. |

Old V1 documents must remain untouched in any review candidate. Default is V1; only a server-controlled, separately authorized mechanism may activate V2. No dual limiter quota, silent migration or client version selection is authorized. **P11 UNPROVEN**.

## Exact state-lifetime bound under stated assumptions

For a valid anchored window starting at `s`, its last unlocked old-window request can be captured at `s+HOUR-1 ms`. A new lock then ends at `s+HOUR+LOCK-1 ms` (74m59.999s). Active-lock rejections do not extend this bound. This is the maximum ordinary old-window influence measured from its anchor, not an indefinite lifetime of the stored document.

If all old requests are fully drained/fenced and `T` is the maximum captured timestamp of any V1 operation, every ordinary old window start is <=T and every lock was established from a captured time <=T. Thus window expiry <=T+60m and lock expiry <=T+15m. At an authoritative time >=T+60m both are expired. The proof requires finite valid state, a known T, bounded clock skew, no future-dated malformed state, and no later/in-flight V1 writer. It gives a conditional *sufficient* quiescence bound; it is not a deployable no-downtime cutover plan. Continuing V1 admissions during the wait advances T. A live residual-state bridge remains unproved.
