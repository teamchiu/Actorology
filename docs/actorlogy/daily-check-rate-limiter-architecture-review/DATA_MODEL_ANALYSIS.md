# Candidate Firestore data model and cost boundary

Current V1: one server-only `_rate_limits/{scope}_{actorHash}` document per actor/scope. Each fresh miss uses one transactional read and normally one write to that same doc; locked rejects read without write. Numeric state and scope only; no health data. No new Rules access.

**Unselected conceptual V2 candidate**, not an implementation path commitment:

| Resource | Tentative path under server-only actor hash | Cardinality | Typical operations | Open issue |
| --- | --- | --- | --- | --- |
| Window generation | `_rate_limit_v2/{actorHash}/generations/{generationId}` | one per active window; lifetime unbounded | point read; conditional create/rollover only | exact first-request anchor and single-winner transition |
| Permit slots | `.../generations/{generationId}/slots/{0..11}` | 12 per generation | randomized point probe(s), create-only claim | collisions, strict unknown-outcome recovery |
| Lock state/event | `.../generations/{generationId}/locks/{cycleId}` | per re-lock cycle; potentially multiple | read/check, conditional create or update only on boundary | no hot transactional read/write; cross-window precedence |
| Request dedupe | `_rate_limit_v2/{actorHash}/requests/{requestKey}` | unbounded without retention | point read/create | stable trustworthy logical key absent |

The exact collection names, indexing exemptions, TTL, maximum lifetime documents, and read/write budget are **not frozen**. A happy-path claim might require one generation read, one lock read, up to 12 slot reads and one slot create; rejection may inspect all 12 plus lock transition. This is more expensive than V1. No composite index is inherently required by the point-read sketch, but real query/index behavior must be specified and emulator-verified. [Firestore TTL](https://firebase.google.com/docs/firestore/ttl) is asynchronous and deletes no subcollections automatically; it cannot be used as an admission-correctness clock. Enabling TTL or changing indexes is a separately authorized cloud change.

All candidate state must contain **zero health payload, comments, body details, or credentials**; identifiers should be server-scoped pseudonymous hashes. Admin SDK server-only access; client direct read/write denied; no Rules expansion. Actor-to-Actor/cross-project/Production individual-data access remains zero. Logging may contain only policy outcome and safe request correlation, not answers or tokens.

For completeness, unselected option footprints (all server-only and zero health payload; no Rules expansion):

| Option | Conceptual path/cardinality | Operations per fresh attempt | Index/retention implication |
| --- | --- | --- | --- |
| A shared transaction | existing `_rate_limits/{scope}_{hash}`; one actor doc | one transactional read + usually one write, SDK retries | existing schema/prune only; hot doc retained |
| B atomic increment | same actor counter; one doc | atomic increment plus separate read/decision, possible lock/reset writes | no new composite index; hot doc retained |
| C sharded counter | `_rate_limit_v2/{actorHash}/shards/{shardId}`; configured shard count | one shard write, aggregate reads across all shards for decision | shard-count read/cost tradeoff; old shards need retention |
| D permit slots | generation, ≤12 slots per generation, lock/dedupe as above | point reads/probes and one conditional create; boundary coordination | exact index/TTL/cost unresolved |
| E append-only events | `_rate_limit_v2/{actorHash}/admissions/{requestId}`; unbounded | count/query recent events plus create | time/query index and retention; query/create race remains |
| F dedicated service | no Firestore limiter doc required, external actor-key state | service atomic operation per attempt | new provider/availability/cost/retention and IAM, not authorized |

No candidate path above is an approved schema. Any TTL, index, IAM, service or retention execution requires separate approval.
