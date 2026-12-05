# Idempotency Design

> DESIGN ONLY. WRITE EXECUTION NOT AUTHORIZED. MIGRATION NOT AUTHORIZED. BACKFILL NOT AUTHORIZED. DEPLOYMENT NOT AUTHORIZED. PRODUCTION DATA ACCESS NOT AUTHORIZED.

Scope: authenticatedActorId + verifiedProjectId + productionDayKey + questionnaireVersion + idempotencyKey. No idempotency store is implemented.

| case | outcome | writeBehavior |
| --- | --- | --- |
| same scope + same key + same payload | SAME_LOGICAL_SUBMISSION | return prior result; no duplicate write |
| same scope + same key + different payload | IDEMPOTENCY_CONFLICT | reject |
| different actor + same key | INDEPENDENT_SCOPE | independent after authority verification |
| different project + same key | INDEPENDENT_SCOPE | independent after authority verification |
| retry | REPLAY_PRIOR_OUTCOME | no duplicate write |
| replacement | NOT_AUTHORIZED | reject |
| revision | NOT_AUTHORIZED | reject |
