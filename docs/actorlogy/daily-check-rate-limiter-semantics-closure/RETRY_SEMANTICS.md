# Retry and Daily Check authority

`V1_CURRENT_RETRY_SEMANTIC = AMBIGUOUS` as a single unconditional classification. Conditional behavior is code-proven:

1. Authority write succeeds, HTTP response lost: a later same actor/production/server-KST-date request finds scoped or matching legacy authority before limiter and returns `REUSE_EXISTING`, with no new limiter charge (assuming successful lookup). A concurrent precheck miss can still charge before the authority transaction discovers existing.
2. Limiter transaction commits but authority write never occurs: a retry with no authority record traverses limiter again. It consumes another count or receives 429; there is no logical-request deduplication.
3. Limiter transaction outcome unknown: client cannot know if charge committed. Reissuing the request can double-charge. A 500 is not proof of non-commit.

`res.locals.requestId` is a new server UUID per HTTP invocation. Ordinary client body supplies date, productionId, answers and a capability marker, not a stable immutable limiter attempt ID. Client date is not server KST authority. Optional gated Canonical idempotency key is not available as a general Daily Check limiter key. Actor+production+KST-date describes authority uniqueness, not distinguishable attempts prior to successful authority write. An arbitrary client UUID alone is not authorization. New authenticated, context-bound request identity and abuse rules require separate approval if desired.

## Correction: two different retry boundaries

The current conditional behavior is deterministic once authority/commit state is known. `AMBIGUOUS` describes the requested *single unconditional* retry classification and the future policy choice; it does not mean the code has unknowable branches.

An internal storage RPC retry during the **same HTTP invocation** can use the existing server-generated requestId, bound to authenticated actor and elected generation, to reconcile ownership of an attempted permit. It must persist/check the attempted slot and stop probing while commit outcome is unknown. This does not require a new client logical-request contract. The standalone proof models that narrow recovery and spends exactly one permit despite 20 read-back retries.

A **new HTTP request** after client response loss receives a new requestId. Current V1 charges it again if the authoritative precheck still misses. Deduplicating those HTTP invocations would change current observable charging semantics and would require a separate approved contract. Recommended decision for the next review is to preserve current conditional HTTP charging, while requiring same-invocation storage reconciliation; this recommendation is not an approval or implementation.
