# Security Alert Policy

> Status: PILOT_READINESS_GAP_CLOSURE_REVIEW · APRR-0.1-DRAFT · REVIEW ONLY
>
> PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
> PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
> MIGRATION AUTHORIZATION = NOT ACTIVE
> CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE
> DEPLOYMENT AUTHORIZATION = NOT ACTIVE

One observed event causes immediate escalation for each of the following:

- PRIVACY_BOUNDARY_VIOLATION
- UNAUTHORIZED_READ_ACCEPTED
- UNAUTHORIZED_WRITE_ACCEPTED
- PRODUCTION_ENVIRONMENT_ESCAPE
- PROJECT_ISOLATION_BYPASS
- AUTHORITY_BYPASS
- APP_CHECK_BYPASS
- CANONICAL_LEGACY_UNEXPLAINED_DATA_LOSS

Default response: mark Canonical Gate OFF as the technical candidate, begin SYSTEM_OPERATOR incident review, preserve privacy-safe evidence, and escalate to PRODUCT_OWNER. Gate-off must be controlled and reversible; no destructive rollback is automatic.

General App Check rejection-rate and latency signals are **MONITOR_ONLY_UNTIL_BASELINE**. This review invents no percentage, count-window, or latency threshold. Hosted synthetic measurements must establish a baseline before a quantitative threshold can be proposed and approved.
