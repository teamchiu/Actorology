# Replay, Idempotency and Retry Contract

> Status: PILOT_READINESS_IMPLEMENTATION_AUTHORIZATION_REVIEW · APRIR-0.1-DRAFT · REVIEW ONLY
>
> PILOT READINESS IMPLEMENTATION AUTHORIZATION = NOT ACTIVE
> PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
> PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
> DEPLOYMENT AUTHORIZATION = NOT ACTIVE
> MIGRATION AUTHORIZATION = NOT ACTIVE
> CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE

## Failure and Retry Matrix

| condition | client | server | retry | result |
| --- | --- | --- | --- | --- |
| limited-use token acquisition failure | do not send request; keep logical submission queued | NOT_REACHED | fresh token on next online attempt | APP_CHECK_TOKEN_ACQUISITION_FAILED |
| missing token | no success acknowledgement | reject before Auth and write | fresh limited-use token permitted | APP_CHECK_TOKEN_MISSING |
| invalid token | preserve queue for one fresh-token retry; then operator-visible failure | reject 401 before write | never reuse invalid token | APP_CHECK_TOKEN_INVALID |
| alreadyConsumed | acquire fresh token and retry same immutable logical payload/key | reject 401 before write | single bounded retry candidate | APP_CHECK_REPLAY_REJECT |
| IAM permission failure | retain queue; no tight retry loop | fail closed and emit closed-metadata critical operational event | operator remediation required | APP_CHECK_CONSUMPTION_PERMISSION_DENIED |
| App Check service/network failure | retain queue | fail closed with 503 candidate and no write | bounded exponential network retry outside current request | APP_CHECK_SERVICE_UNAVAILABLE |
| fresh token + same idempotency key + same payload | reuse logical payload/key; new token only | business idempotency resolves existing record | success | SAME_LOGICAL_SUBMISSION |
| fresh token + same idempotency key + mutated payload | must not mutate queued payload | reject conflict | new logical submission requires new key and explicit user intent | IDEMPOTENCY_CONFLICT |

## Exact Current Surfaces

| surface | filePath | symbols | symbol | current | identity | scope | payloadMutationCheck | limitation |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| offlineQueue | src/stores/useOfflineQueueStore.ts | enqueue<br>flushQueue |  | AES-GCM IndexedDB queue, actor/project/date scoped, maximum 3 items, 7-day age, online flush |  |  |  |  |
| encryptedStorage | src/utils/encryptedQueueStorage.ts | persistEncryptedQueueItem<br>loadEncryptedQueue<br>deleteEncryptedQueueItem |  |  | userId:productionId:date |  |  |  |
| networkSubmission | src/services/checkinSubmission.ts |  | submitDailyCheck | fresh apiClient call on every flush attempt |  |  |  |  |
| businessIdempotency | functions/src/writePath/canonicalIdempotency.ts | canonicalScope<br>scopedIdempotencyHash<br>resolveCanonicalIdempotency |  |  |  | actor\|verifiedProject\|productionDayKey\|questionnaireVersion\|idempotencyKey | payloadHash mismatch -> IDEMPOTENCY_CONFLICT |  |
| legacyIdempotency | functions/src/routes/me.ts |  | POST /me/daily-check |  |  | checkins/{actorId}_{serverKstDate} |  | existing Legacy record returns existing:true and does not compare a client idempotency key |

## Frozen Semantics

- Same logical submission: The offline item payload and business idempotency key are immutable; every delivery attempt obtains a new limited-use App Check token
- Mutated retry: Mutation under an existing business idempotency key is rejected as IDEMPOTENCY_CONFLICT; App Check token freshness cannot convert it into a new logical submission
- Known implementation gap: The active Web DailyCheckSubmission does not currently construct or send canonicalSubmission/idempotencyKey; hosted idempotency case must use an authorized synthetic canonical request or a separately authorized Legacy idempotency extension
