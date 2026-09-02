# STOP and Rollback Matrix

AFECR-001 / AFECR-0.1-DRAFT / parent APRIR-0.1-DRAFT

Correction authority: HUMAN-APPROVAL-028 / baseline 14a1e5cb64e0c63b96214ddd14041920f5b82d7e

Status: **FIREBASE_PILOT_EXTERNAL_CHANGE_AUTHORIZATION_REVIEW**

Review date: 2026-09-02

> REVIEW ONLY. This document authorizes no Firebase/GCP access or mutation, IAM change, Hosted E2E, deployment, Production Write/Pilot, retention execution, or real token/data access.

| phase | stop | rollback | evidence |
| --- | --- | --- | --- |
| PILOT_PROJECT_IDENTITY_AND_CREATION | missing exact ID, ID conflict, existing Production project reuse, or Production data plan | no alternate ID selected automatically; approved decommission procedure only | Product Owner decision plus project identity receipt |
| BASE_FIREBASE_RESOURCE_CONFIGURATION | wrong location, Rules hash mismatch, or unexpected existing resource | gate OFF and resource-specific approved decommission; irreversible locations documented | Web App/Auth/Firestore/Hosting/Functions environment receipts |
| APP_CHECK_AND_IAM_CONFIGURATION | principal unresolved/mismatch, broader role, wildcard, or wrong project | gate OFF; remove only exact binding and provider configuration | App Check registration and exact IAM binding diff |
| SYNTHETIC_HOSTED_DEPLOYMENT | unaccepted relevant High/Critical, real data/config, or retry-integrity weakening | rollback synthetic Functions revision and Hosting channel | release IDs, disposition records and zero-real-data attestation |
| HOSTED_APP_CHECK_E2E | any case missing, unexpected status/write, wrong-project or wrong-app acceptance, or PII log | gate OFF and validation deployment rollback | privacy-safe network traces plus pre/post counts for all seven cases |
| PILOT_DATA_AND_OPERATION_READINESS | any unresolved real-Pilot data or operation blocker | no real Pilot data admitted; gates remain OFF | independent acceptance records for each prerequisite |
| PRODUCTION_PILOT_AUTHORIZATION | implicit reuse of any earlier gate approval or unnamed release/user envelope | no Production Pilot activation or deployment | separate signed authorization naming exact release, scope and rollback |

Global emergency order: stop new requests, set Pilot/canonical/retention gates false, preserve privacy-safe evidence, verify downstream write counts, then perform only the exact separately authorized rollback. Never delete evidence or actual records merely to restore a green test.
