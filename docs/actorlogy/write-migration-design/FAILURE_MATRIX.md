# Failure Matrix

> DESIGN ONLY. WRITE EXECUTION NOT AUTHORIZED. MIGRATION NOT AUTHORIZED. BACKFILL NOT AUTHORIZED. DEPLOYMENT NOT AUTHORIZED. PRODUCTION DATA ACCESS NOT AUTHORIZED.

| failureCode | writeAllowed | retryable | rollbackRequired | operatorReviewRequired | privacySafeAuditCode |
| --- | --- | --- | --- | --- | --- |
| AUTHENTICATION_NOT_VERIFIED | false | false | false | false | AUTH_NOT_VERIFIED |
| ROLE_NOT_VERIFIED | false | false | false | false | ROLE_NOT_VERIFIED |
| APPROVAL_NOT_VERIFIED | false | false | false | true | APPROVAL_NOT_VERIFIED |
| PROJECT_MEMBERSHIP_NOT_VERIFIED | false | false | false | true | MEMBERSHIP_NOT_VERIFIED |
| CONSENT_NOT_VERIFIED | false | false | false | true | CONSENT_NOT_VERIFIED |
| CONSENT_VERSION_MISMATCH | false | false | false | true | CONSENT_VERSION_MISMATCH |
| IDEMPOTENCY_CONFLICT | false | false | false | true | IDEMPOTENCY_CONFLICT |
| CANONICAL_VALIDATION_FAILED | false | false | false | false | CANONICAL_VALIDATION_FAILED |
| LEGACY_COMPATIBILITY_FAILED | false | true | true | true | LEGACY_COMPATIBILITY_FAILED |
| UNSAFE_FIELD_MAPPING | false | false | false | true | UNSAFE_FIELD_MAPPING |
| AMBIGUOUS_MISSINGNESS | false | false | false | true | AMBIGUOUS_MISSINGNESS |
| BODY_REGION_DICTIONARY_UNAVAILABLE | false | false | false | true | BODY_REGION_DICTIONARY_UNAVAILABLE |
| DUAL_WRITE_PARTIAL_FAILURE | false | true | true | true | DUAL_WRITE_PARTIAL_FAILURE |
| WRITE_TIMEOUT | false | true | true | true | WRITE_TIMEOUT |
| RETRY_EXHAUSTED | false | false | true | true | RETRY_EXHAUSTED |
| VERSION_MISMATCH | false | false | false | true | VERSION_MISMATCH |
