# Replay and Idempotency Interaction

> Status: PILOT_READINESS_GAP_CLOSURE_REVIEW · APRR-0.1-DRAFT · REVIEW ONLY
>
> PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
> PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
> MIGRATION AUTHORIZATION = NOT ACTIVE
> CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE
> DEPLOYMENT AUTHORIZATION = NOT ACTIVE

App Check token uniqueness is not business idempotency uniqueness.

| App Check credential | Idempotency key | Payload | Result |
|---|---|---|---|
| Same already-consumed token | Any | Any | APP_CHECK_REPLAY_REJECT |
| Fresh limited-use token | Same | Same | SAME_LOGICAL_SUBMISSION |
| Fresh limited-use token | Same | Mutated | IDEMPOTENCY_CONFLICT |
| Fresh limited-use token | New | Valid new payload | normal gated submission candidate |

Consumption protects transport replay; the existing idempotency contract protects logical submission identity. The offline queue must preserve the business idempotency key and canonical payload hash while acquiring a fresh token per attempt.
