# Idempotency Compatibility

> Synthetic-only compatibility assessment. No real-user or production data was accessed. Migration, writes, deployment, push, and production use are unauthorized. Legacy composites must not be migrated into the canonical contract.

Legacy scope: authenticatedActorId + serverLocalDate. Canonical scope: authenticatedActorId + verifiedProjectId + productionDayKey + questionnaireVersion + idempotencyKey. Legacy scope omits verifiedProjectId, questionnaireVersion and explicit idempotencyKey. This mismatch is BLOCKED and cannot be repaired by fabricating an idempotency key.
