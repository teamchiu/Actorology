# Pilot External Preconditions

AFECR-001 / AFECR-0.1-DRAFT / parent APRIR-0.1-DRAFT

Correction authority: HUMAN-APPROVAL-028 / baseline 14a1e5cb64e0c63b96214ddd14041920f5b82d7e

Status: **FIREBASE_PILOT_EXTERNAL_CHANGE_AUTHORIZATION_REVIEW**

Review date: 2026-09-02

> REVIEW ONLY. This document authorizes no Firebase/GCP access or mutation, IAM change, Hosted E2E, deployment, Production Write/Pilot, retention execution, or real token/data access.

## Open P0/P1

| priority | id | item | earliestBlockingGate | closure |
| --- | --- | --- | --- | --- |
| P0 | AFECR-BLOCK-001 | Exact dedicated Pilot Project ID is unresolved and must not be invented, selected or guessed | GATE_A | Product Owner supplies the exact Project ID; availability is verified only under a separately authorized external operation |
| P0 | AFECR-BLOCK-002 | Gate A project naming, organization/account/billing target and project-creation principal are not confirmed | GATE_A | Product Owner configuration and project-creation authorization review records every exact value and principal |
| P0 | AFECR-BLOCK-003 | Region/location decision remains a repository candidate rather than an approved irreversible resource decision | GATE_B | approve the exact Functions region and Firestore location before database creation |
| P0 | AFECR-BLOCK-004 | Actual Gen2 runtime principal is unresolved | GATE_C | after project number/resource identity exists, verify the actual Gen2 service account and scope roles/firebaseappcheck.tokenVerifier to it |
| P1 | AFECR-BLOCK-005 | 12 current High advisories lack advisory-specific remediation or explicit evidence-based security acceptance | GATE_D | for every advisory, remediate or record all required security-acceptance fields before synthetic public deployment |
| P1 | AFECR-BLOCK-006 | Legacy business idempotency lacks explicit design, implementation and independent acceptance | GATE_F | complete the required workstream before Gate F; before Gate D, prove a disposition sufficient for HOSTED-06 without weakening retry integrity |
| P1 | AFECR-BLOCK-007 | HOSTED-01 through HOSTED-07 have not run on an authorized synthetic hosted surface | GATE_E | after Gate D, execute all seven cases; wrong-project or wrong-app acceptance is FAIL / STOP |
| P0 | AFECR-BLOCK-008 | productions/{productionId}.endedAt has no authoritative source/type/writer/null/timezone/reopen/correction contract | GATE_F | separately design, authorize, implement and accept the audited server-owned lifecycle contract; infer no value from last check-in or current date |
| P1 | AFECR-BLOCK-009 | Retention disposition, security monitoring/runbook and reconciliation ownership are not accepted for real Pilot operation | GATE_F | complete and independently accept each operational workstream without enabling retention execution |
| P1 | AFECR-BLOCK-010 | External environment acceptance audit has not passed | GATE_F | complete after Hosted E2E and all data/operation prerequisites close |
| P0 | AFECR-BLOCK-011 | Separate Product Owner Production Pilot and deployment authorization is absent | GATE_G | after Gate F PASS, obtain exact separate authorization; no earlier gate carries authority forward |

## Gate A-G Status

| id | name | currentStatus | eligible | blockers |
| --- | --- | --- | --- | --- |
| GATE_A | PILOT_PROJECT_IDENTITY_AND_CREATION | BLOCKED_PRODUCT_OWNER_CONFIGURATION_REQUIRED | false | AFECR-BLOCK-001; AFECR-BLOCK-002 |
| GATE_B | BASE_FIREBASE_RESOURCE_CONFIGURATION | BLOCKED_BY_GATE_A_AND_REGION_DECISION | false | AFECR-BLOCK-001; AFECR-BLOCK-003 |
| GATE_C | APP_CHECK_AND_IAM_CONFIGURATION | BLOCKED_BY_GATE_B_AND_UNRESOLVED_GEN2_PRINCIPAL | false | AFECR-BLOCK-004 |
| GATE_D | SYNTHETIC_HOSTED_DEPLOYMENT | BLOCKED_BY_GATE_C_AND_DEPENDENCY_SECURITY_DISPOSITIONS | false | AFECR-BLOCK-005 |
| GATE_E | HOSTED_APP_CHECK_E2E | BLOCKED_BY_GATE_D_AND_NOT_RUN | false | AFECR-BLOCK-007 |
| GATE_F | PILOT_DATA_AND_OPERATION_READINESS | BLOCKED_BY_DATA_AND_OPERATION_READINESS_WORKSTREAMS | false | AFECR-BLOCK-005; AFECR-BLOCK-006; AFECR-BLOCK-008; AFECR-BLOCK-009; AFECR-BLOCK-010 |
| GATE_G | PRODUCTION_PILOT_AUTHORIZATION | BLOCKED_BY_GATE_F_AND_SEPARATE_AUTHORIZATION | false | AFECR-BLOCK-011 |

## Gate

- Review package integrity: **PASS**
- External-change readiness: **BLOCKED**
- Eligibility: **ELIGIBLE FOR GATE-A PRODUCT OWNER CONFIGURATION AND PROJECT-CREATION AUTHORIZATION REVIEW**

All P0/P1 items must close with evidence before external-change authorization or Production Pilot approval can be considered.
