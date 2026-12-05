# Retention Implementation Plan

> Status: PILOT_READINESS_GAP_CLOSURE_REVIEW · APRR-0.1-DRAFT · REVIEW ONLY
>
> PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
> PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
> MIGRATION AUTHORIZATION = NOT ACTIVE
> CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE
> DEPLOYMENT AUTHORIZATION = NOT ACTIVE

Future work requires separate implementation authorization.

1. Inventory collections and fields; map each to RAW_DAILY_CHECK, CONSENT, SECURITY_AUDIT, LEGAL_OR_CONTRACT, or DEIDENTIFIED_AGGREGATE.
2. Define the project-end source of truth and calculate expiry as project end plus 90 days for raw Daily Check records.
3. Build a dry-run inventory that reports counts and opaque record IDs without raw content.
4. Require an approval runbook before execution; ensure project-scoped queries and bounded batches.
5. Delete or irreversibly de-identify expired raw records. De-identification must be tested against re-identification and linkage risk.
6. Emit privacy-safe audit receipts, failure alerts, retry state, and completion verification.
7. Test boundary dates, multiple-project membership, partial failure/resume, idempotent rerun, legal hold isolation, aggregate separation, and unauthorized cross-project access.

No deletion job, data access, migration, backfill, or Production action was performed in Step 2J.
