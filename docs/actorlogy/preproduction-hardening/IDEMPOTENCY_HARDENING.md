# Idempotency Hardening

> DESIGN REVIEW ONLY
> PRODUCTION WRITE NOT AUTHORIZED
> PILOT NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> APP CHECK CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

Status: **DESIGN REVIEW ONLY**. No implementation or execution authority is granted.

| setting | decision |
| --- | --- |
| scope | ["authenticatedActorId","verifiedProjectId","productionDayKey","questionnaireVersion","idempotencyKey"] |
| storageLifetime | PRODUCT_OWNER_DECISION_REQUIRED |
| conflictRetention | PRODUCT_OWNER_DECISION_REQUIRED |
| retryWindow | PRODUCT_OWNER_DECISION_REQUIRED |
| keyHashing | SHA_256_SCOPE_HASH_CANDIDATE_REQUIRES_SECURITY_REVIEW |
| collisionHandling | FAIL_CLOSED_OPERATOR_REVIEW_REQUIRED |
| operatorVisibility | PII_FREE_SCOPED_EVENT_ONLY |
| privacyClassification | PSEUDONYMOUS_INTEGRITY_METADATA_REVIEW_REQUIRED |
| orderingRequirement | Legacy accepted before Canonical idempotency access |
| implementationAuthorized | false |

No retention period or retry window is inferred.