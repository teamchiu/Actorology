# Idempotency Gap Analysis

> REVIEW ONLY. IMPLEMENTATION NOT AUTHORIZED. PRODUCTION WRITE NOT AUTHORIZED. DEPLOYMENT NOT AUTHORIZED. MIGRATION NOT AUTHORIZED.

## Existing runtime

| element | status | evidence |
| --- | --- | --- |
| request id | PARTIAL | A random server requestId is created for tracing only; it is not accepted or stored as an idempotency key. |
| record id | IMPLEMENTED | Legacy record id is deterministic actorId_serverDate. |
| actor/day unique key | IMPLEMENTED | checkins/{actorId}_{date} provides one legacy record per actor/server day across all projects. |
| duplicate suppression | IMPLEMENTED | Pre-read and transactional re-read return the existing record without another create. |
| retry safety | PARTIAL | Same actor/day returns the prior legacy record, but mutated payload is not conflict-checked and project/questionnaire/key are outside scope. |
| Firestore transaction | IMPLEMENTED | runTransaction rechecks the record before creation. |
| create vs set/update | IMPLEMENTED | Active route uses tx.create; latent direct client writer is not the active submit path. |
| conflict detection | PARTIAL | Existence is detected, but same key with changed payload is acknowledged as existing instead of a canonical conflict. |

## Canonical five-element gap

| element | status | gap |
| --- | --- | --- |
| authenticatedActorId | PRESENT | Verified server uid is available. |
| verifiedProjectId | PRESENT_NOT_KEYED | Membership is verified, but project is absent from record/idempotency key. |
| productionDayKey | PARTIAL | Server KST date exists; versioned production-day resolution is absent. |
| questionnaireVersion | NOT_FOUND | No client field, server pin, or key component in the legacy endpoint. |
| idempotencyKey | NOT_FOUND | No logical submission key or payload fingerprint conflict check. |
