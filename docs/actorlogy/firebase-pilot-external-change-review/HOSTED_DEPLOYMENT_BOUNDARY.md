# Hosted Deployment Boundary

AFECR-001 / AFECR-0.1-DRAFT / parent APRIR-0.1-DRAFT

Status: **FIREBASE_PILOT_EXTERNAL_CHANGE_AUTHORIZATION_REVIEW**

Review date: 2026-09-01

> REVIEW ONLY. This document authorizes no Firebase/GCP access or mutation, IAM change, Hosted E2E, deployment, Production Write/Pilot, retention execution, or real token/data access.

| order | phase | go | stop | rollback | evidence |
| --- | --- | --- | --- | --- | --- |
| 2 | SYNTHETIC_HOSTED_VALIDATION_DEPLOYMENT | EXT-006 and EXT-007 deployment authorization specifically active | real identity/data/config appears or dependency gate not accepted | rollback validation revision/channel | release IDs and zero-real-data attestation |
| 4 | HOSTED_SYNTHETIC_01_07 | all preconditions true | any non-expected status, write count, wrong-project acceptance or PII log | gate OFF and validation deployment rollback | network traces without tokens plus pre/post counts |
| 7 | PRODUCTION_PILOT_DEPLOYMENT_SEPARATE | separate deployment and Production Pilot authorizations name exact release and user envelope | implicit reuse of hosted-validation approval | gate OFF and previous release rollback | release receipt and <=20 approved users |

Hosted synthetic validation deployment is a temporary validation surface. It does not authorize or imply Production Pilot deployment. Each needs a separate owner decision naming the exact release, project, operator, values, evidence and rollback.
