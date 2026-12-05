# Rollback Ownership

> Status: PILOT_READINESS_GAP_CLOSURE_REVIEW · APRR-0.1-DRAFT · REVIEW ONLY
>
> PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
> PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
> MIGRATION AUTHORIZATION = NOT ACTIVE
> CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE
> DEPLOYMENT AUTHORIZATION = NOT ACTIVE

| Responsibility | Owner |
|---|---|
| Detection | SYSTEM_OPERATOR |
| Technical gate-off | SYSTEM_OPERATOR |
| Reconciliation review | TEAM_CHIU_LEAD |
| Operational review | TEAM_CHIU_LEAD |
| Restart / Pilot decision | PRODUCT_OWNER |

For any one-event critical alert, SYSTEM_OPERATOR validates the signal and may execute the separately authorized fail-closed gate-off runbook. TEAM_CHIU_LEAD assesses operational impact and coordinates participant handling. Only PRODUCT_OWNER may approve restart or Pilot continuation. No role may perform automatic destructive rollback, migration, deletion, or data rewrite.
