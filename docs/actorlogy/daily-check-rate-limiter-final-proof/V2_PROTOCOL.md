# ACTOR_WINDOW_DISTRIBUTED_PERMIT_V2 — proposed protocol, rejected for selection

Logical namespace only: `(authenticated actor, generation sequence, slot 0..11)` and `(actor, generation, immutable lock cycle)`. Physical Firestore paths are NOT frozen because proof is blocked. No shared mutable admission counter. Model code: `scripts/daily-check-rate-limiter-final-proof-model.mjs`.

```text
context := server-generated attempt ID, one immutable server attemptTime
if exact authoritative Daily Check precheck succeeds: REUSE_EXISTING, charge 0
read elected actor generation/lifecycle
if absent: atomically create generation AND this attempt's first permit
  ALREADY_EXISTS -> read winner and continue; do not create a second generation
if active lock contains attemptTime: 429, no mutation
if attemptTime is before winner.windowStart: protocol has no valid admission rule
if old window expired and no active lock: elect exactly one successor AND first permit
if active window: probe all 12 server-selected slots
  success or verified own slot -> ADMIT once
  confirmed other owner -> next slot
  ambiguous outcome -> reconcile the SAME slot; unresolved -> sanitized 500
if all 12 confirmed occupied by other attempts: establish/observe one lock cycle; 429
```

Initial generation and first permit must be one atomic create batch: otherwise a process can create an anchored window and die without the first admitted attempt. This lifecycle batch is rare, not a mutation for every admitted request.

Three variants were evaluated. Independent create-only generation/lock documents have a late-lock versus rollover race. A single create-only lifecycle decision per predecessor could arbitrate those transitions, but needs a concrete chain/lookup/fence protocol and does not by itself solve earlier captured attempts losing to a later anchor. A transaction reading a lifecycle guard and creating only an individual slot can fence stale generation claims, but its shared read-lock/lifecycle contention and immutable earlier-time outcome are not proved. No variant is selected. No conclusion that *every possible architecture* is impossible is claimed.

## Firestore operation and index analysis

| Stage | Intended Firestore operation | Missing proof / consequence |
|---|---|---|
| Generation observation | get of deterministic election/head hint | Hint is not authority; immutable successor chain must converge |
| Initial election | atomic batch of create generation + create first permit | Expected conflict reads winner; earlier frozen-time loser unresolved |
| Ordinary admission | create one slot, get on conflict/unknown | No shared counter write; pending same-slot owner reconciliation |
| Exhaustion | get each of the 12 deterministic slots (or getAll) | Only confirmed other owners prove quota; failed get is internal failure |
| Active lock | get immutable cycle/event | Read-only rejection, no extension |
| Lock establishment | create one immutable cycle | Need one authoritative predecessor/terminal transition |
| Rollover | proposed atomic batch of predecessor decision + successor + first permit | Must arbitrate concurrent lock and fence cached claims; not proved |
| Shared mutable head | optional rare lifecycle set, never per admission | Cannot be trusted without exact conditional/fencing rule; not selected |
| Guarded variant | transaction reading lifecycle guard and creating individual permit | Shared guard's contention/clock behavior is unproved; not selected |

Normal create-only permit acquisition uses no transaction in the model. Lifecycle atomic oracles are explicitly stronger than the above unfenced Firestore calls and are not implementation proof. Model transactions=0 is not sufficient evidence of a correct realizable protocol.

No aggregate/query count is used for quota. Slot IDs are finite and deterministic; no composite index is needed for slot occupancy. Latest-generation/lock discovery could require an ordered query or chain/head hint, but neither exact query/index nor correctness is frozen. A query returning a supposedly serialized count is rejected. Physical collections, indexes and Rules are deferred until full proof succeeds.
