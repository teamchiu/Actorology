# Retention Disposition Matrix

AFECR-001 / AFECR-0.1-DRAFT / parent APRIR-0.1-DRAFT

Status: **FIREBASE_PILOT_EXTERNAL_CHANGE_AUTHORIZATION_REVIEW**

Review date: 2026-09-01

> REVIEW ONLY. This document authorizes no Firebase/GCP access or mutation, IAM change, Hosted E2E, deployment, Production Write/Pilot, retention execution, or real token/data access.

| recordClass | disposition | currentAction |
| --- | --- | --- |
| RAW_DAILY_CHECK | DELETE_CANDIDATE_AFTER_ENDED_AT_PLUS_90_UTC | NONE |
| CONSENT_EVIDENCE | EXCLUDED_PRESERVE | NONE |
| SECURITY_AUDIT_EVIDENCE | EXCLUDED_PRESERVE | NONE |
| LEGAL_CONTRACT_EVIDENCE | EXCLUDED_PRESERVE | NONE |
| DEIDENTIFIED_AGGREGATE | EXCLUDED_PRESERVE_ONLY_AFTER_DEIDENTIFICATION_VERIFICATION | NONE |
| FINAL_REPORT_ARTIFACT | EXCLUDED_PRESERVE | NONE |
| UNKNOWN | OPERATOR_REVIEW_REQUIRED_NEVER_AUTODELETE | NONE |

Unknown classes are never auto-deleted. Excluded classes remain preserved, and deidentified aggregates require independent deidentification verification. Actual deletion count: **0**.
