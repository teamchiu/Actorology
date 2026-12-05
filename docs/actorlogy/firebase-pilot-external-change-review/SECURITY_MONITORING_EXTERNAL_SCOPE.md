# Security Monitoring External Scope

AFECR-001 / AFECR-0.1-DRAFT / parent APRIR-0.1-DRAFT

Correction authority: HUMAN-APPROVAL-028 / baseline 14a1e5cb64e0c63b96214ddd14041920f5b82d7e

Status: **FIREBASE_PILOT_EXTERNAL_CHANGE_AUTHORIZATION_REVIEW**

Review date: 2026-09-02

> REVIEW ONLY. This document authorizes no Firebase/GCP access or mutation, IAM change, Hosted E2E, deployment, Production Write/Pilot, retention execution, or real token/data access.

- Threshold candidate: ONE_EVENT_IN_FIVE_MINUTES_CRITICAL
- Payload policy: CLOSED_METADATA_ONLY_NO_UID_EMAIL_PHONE_RAW_TOKEN_ANSWERS_NOTES_BODY_REGION_OR_FREE_TEXT
- External delivery now: **0**

| event | metric | source | action |
| --- | --- | --- | --- |
| PRIVACY_BOUNDARY_VIOLATION | actorology/pilot/privacy_boundary_violation | privacy serializer rejection or synthetic canary | Pilot gate OFF; privacy owner and Product Owner escalation |
| UNAUTHORIZED_READ_ACCEPTED | actorology/pilot/unauthorized_read_accepted | hosted negative read postcondition | affected read surface and Pilot gate OFF |
| UNAUTHORIZED_WRITE_ACCEPTED | actorology/pilot/unauthorized_write_accepted | hosted negative write postcondition | write and Pilot gates OFF |
| PRODUCTION_ENVIRONMENT_ESCAPE | actorology/pilot/production_environment_escape | environment/project gate failure | canonical and Pilot gates OFF |
| PROJECT_ISOLATION_BYPASS | actorology/pilot/project_isolation_bypass | wrong-project postcondition | Pilot gate OFF; membership review |
| AUTHORITY_BYPASS | actorology/pilot/authority_bypass | role/status/consent authority postcondition | write gate OFF |
| APP_CHECK_BYPASS | actorology/pilot/app_check_bypass | missing/invalid/consumed token reaches handler or writes | Pilot gate OFF |
| CANONICAL_LEGACY_UNEXPLAINED_DATA_LOSS | actorology/pilot/canonical_legacy_unexplained_data_loss | reconciliation mismatch | canonical gate OFF; preserve Legacy authority; operator reconciliation |

The eight event classes are exact. Monitoring policies, notification channels and synthetic delivery checks require later external-change authorization. No PII-shaped field may enter event payloads or receipts.
