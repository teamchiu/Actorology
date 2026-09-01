# STOP and Rollback Matrix

AFECR-001 / AFECR-0.1-DRAFT / parent APRIR-0.1-DRAFT

Status: **FIREBASE_PILOT_EXTERNAL_CHANGE_AUTHORIZATION_REVIEW**

Review date: 2026-09-01

> REVIEW ONLY. This document authorizes no Firebase/GCP access or mutation, IAM change, Hosted E2E, deployment, Production Write/Pilot, retention execution, or real token/data access.

| phase | stop | rollback | evidence |
| --- | --- | --- | --- |
| OWNER_IDENTITY_AND_SECURITY_DECISIONS | any unresolved identity, owner, High acceptance or endedAt/idempotency blocker | no external change has occurred | signed decision references |
| PROJECT_AND_BASE_RESOURCES | ID collision/reuse, wrong location, Rules hash mismatch | gate OFF and decommission plan; irreversible resources documented | resource identity/location/hash receipts |
| SYNTHETIC_HOSTED_VALIDATION_DEPLOYMENT | real identity/data/config appears or dependency gate not accepted | rollback validation revision/channel | release IDs and zero-real-data attestation |
| APP_CHECK_AND_IAM_CONFIGURATION | actual principal mismatch or broader role requested | Pilot gate OFF, remove exact binding/provider config | app registration and IAM binding diffs |
| HOSTED_SYNTHETIC_01_07 | any non-expected status, write count, wrong-project acceptance or PII log | gate OFF and validation deployment rollback | network traces without tokens plus pre/post counts |
| MONITORING_VALIDATION | missing event, PII payload or failed delivery | gate OFF; preserve evidence; alternate escalation before channel removal | eight synthetic alert receipts |
| PRODUCTION_PILOT_GO_NO_GO | hosted validation deployment authorization is the only authorization or any blocker remains | no Production Pilot deployment | final gate record |
| PRODUCTION_PILOT_DEPLOYMENT_SEPARATE | implicit reuse of hosted-validation approval | gate OFF and previous release rollback | release receipt and <=20 approved users |
| RETENTION_FUTURE_OPERATION | retentionExecutionEnabled false or any unknown class | pause scheduler; gate false; approved recovery only | dry-run, approval, execution and verification receipts |

Global emergency order: stop new requests, set Pilot/canonical/retention gates false, preserve privacy-safe evidence, verify downstream write counts, then perform only the exact separately authorized rollback. Never delete evidence or actual records merely to restore a green test.
