# Reconciliation Ownership

AFECR-001 / AFECR-0.1-DRAFT / parent APRIR-0.1-DRAFT

Status: **FIREBASE_PILOT_EXTERNAL_CHANGE_AUTHORIZATION_REVIEW**

Review date: 2026-09-01

> REVIEW ONLY. This document authorizes no Firebase/GCP access or mutation, IAM change, Hosted E2E, deployment, Production Write/Pilot, retention execution, or real token/data access.

| Condition | Immediate owner | Required action | Product Owner boundary |
| --- | --- | --- | --- |
| Canonical/Legacy unexplained mismatch | Authorized operations operator | canonical gate OFF; preserve Legacy record and privacy-safe evidence | escalation required before any reconciliation mutation |
| Unauthorized read/write accepted | Security operator | affected surface and Pilot gate OFF | incident decision and scope review |
| App Check/IAM failure | Cloud/IAM operator | retain queue; no write; verify exact principal/binding | no broader role without approval |
| Retention ambiguity | Data governance operator | classify as UNKNOWN; no deletion | disposition and execution approval required |

Reconciliation may inspect synthetic or closed metadata only in this phase. It cannot mutate actual records, suppress Legacy authority, or infer missing lifecycle timestamps.
