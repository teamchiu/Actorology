# Security Alert Test Plan

> Status: PILOT_READINESS_IMPLEMENTATION_AUTHORIZATION_REVIEW · APRIR-0.1-DRAFT · REVIEW ONLY
>
> PILOT READINESS IMPLEMENTATION AUTHORIZATION = NOT ACTIVE
> PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
> PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
> DEPLOYMENT AUTHORIZATION = NOT ACTIVE
> MIGRATION AUTHORIZATION = NOT ACTIVE
> CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE

| id | event | method | expected |
| --- | --- | --- | --- |
| ALERT-01 | PRIVACY_BOUNDARY_VIOLATION | ALERT-01 inject prohibited synthetic metadata and assert redaction+alert | one closed-metadata event; disable Pilot Daily Check gate |
| ALERT-02 | UNAUTHORIZED_READ_ACCEPTED | ALERT-02 cross-user/cross-project synthetic read must deny | one closed-metadata event; disable affected read surface and Pilot gate |
| ALERT-03 | UNAUTHORIZED_WRITE_ACCEPTED | ALERT-03 wrong-project/role write must deny and persist zero | one closed-metadata event; disable affected write surface and Pilot gate |
| ALERT-04 | PRODUCTION_ENVIRONMENT_ESCAPE | ALERT-04 production candidate with unresolved project fails closed | one closed-metadata event; canonical and Pilot gates OFF |
| ALERT-05 | PROJECT_ISOLATION_BYPASS | ALERT-05 wrong-project actor and staff scenarios | one closed-metadata event; Pilot gate OFF and membership review |
| ALERT-06 | AUTHORITY_BYPASS | ALERT-06 missing role/status/consent evidence | one closed-metadata event; write gate OFF |
| ALERT-07 | APP_CHECK_BYPASS | ALERT-07 missing/invalid/replay cases persist zero | one closed-metadata event; Pilot gate OFF |
| ALERT-08 | CANONICAL_LEGACY_UNEXPLAINED_DATA_LOSS | ALERT-08 synthetic reconciliation mismatch | one closed-metadata event; canonical gate OFF; preserve Legacy authority; operator reconciliation |

All eight tests are implementation candidates and were not run as deployed alerts in Step 2K.
