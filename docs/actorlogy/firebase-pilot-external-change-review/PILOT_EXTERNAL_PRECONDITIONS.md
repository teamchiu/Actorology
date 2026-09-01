# Pilot External Preconditions

AFECR-001 / AFECR-0.1-DRAFT / parent APRIR-0.1-DRAFT

Status: **FIREBASE_PILOT_EXTERNAL_CHANGE_AUTHORIZATION_REVIEW**

Review date: 2026-09-01

> REVIEW ONLY. This document authorizes no Firebase/GCP access or mutation, IAM change, Hosted E2E, deployment, Production Write/Pilot, retention execution, or real token/data access.

## Open P0/P1

| priority | id | item | closure |
| --- | --- | --- | --- |
| P0 | AFECR-BLOCK-001 | Exact dedicated Pilot project ID, number and Web App ID unresolved | Product Owner supplies and approves exact identities; availability verified under separate access authorization |
| P0 | AFECR-BLOCK-002 | productions/{productionId}.endedAt has no authoritative source/type/writer/reopen/correction contract | separately authorize and implement audited server-owned lifecycle contract before retention external operation |
| P1 | AFECR-BLOCK-003 | Legacy business idempotency lacks explicit key and payload-equivalence check | separately authorize explicit Legacy business idempotency before Pilot |
| P1 | AFECR-BLOCK-004 | 12 current High advisories are non-reachable with evidence but unresolved | explicit Product Owner/security acceptance or separately authorized remediation plus full regressions |
| P1 | AFECR-BLOCK-005 | Actual Gen2 runtime principal unresolved | verify deployed principal after exact project identity and hosted-validation deployment authorization; scope IAM to exact principal |

## Gate

- Review package integrity: **PASS**
- External-change readiness: **BLOCKED**
- Eligibility: **NOT ELIGIBLE FOR FIREBASE PILOT ENVIRONMENT EXTERNAL CHANGE AUTHORIZATION**

All P0/P1 items must close with evidence before external-change authorization or Production Pilot approval can be considered.
