# Dual-write Design

> DESIGN ONLY. WRITE EXECUTION NOT AUTHORIZED. MIGRATION NOT AUTHORIZED. BACKFILL NOT AUTHORIZED. DEPLOYMENT NOT AUTHORIZED. PRODUCTION DATA ACCESS NOT AUTHORIZED.

The matrix is hypothetical. Dual-write remains disabled and unimplemented.

| case | clientResult | canonicalState | legacyState | retryAllowed | compensationRequired | auditRequired | migrationSafetyClassification |
| --- | --- | --- | --- | --- | --- | --- | --- |
| canonical success / legacy success | SUCCESS | COMMITTED_CANDIDATE | COMMITTED | false | false | true | CONSISTENT |
| canonical success / legacy failure | PARTIAL_FAILURE | COMMITTED_CANDIDATE | FAILED | true | true | true | UNSAFE_PARTIAL |
| canonical failure / legacy success | PARTIAL_FAILURE | FAILED | COMMITTED | true | true | true | UNSAFE_PARTIAL |
| canonical failure / legacy failure | FAILURE | FAILED | FAILED | true | false | true | NO_COMMIT |
| timeout | INDETERMINATE | UNKNOWN | UNKNOWN | true | true | true | RECONCILIATION_REQUIRED |
| retry | PRIOR_OR_RETRY_RESULT | IDEMPOTENCY_GATED | IDEMPOTENCY_GATED | true | false | true | DUPLICATE_PROTECTED |
| duplicate | PRIOR_RESULT | UNCHANGED | UNCHANGED | false | false | true | DUPLICATE_SUPPRESSED |
| authority verification failure | REJECTED | NOT_ATTEMPTED | NOT_ATTEMPTED | false | false | true | AUTHORITY_BLOCKED |
