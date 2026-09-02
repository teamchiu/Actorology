# App Check IAM Change Scope

AFECR-001 / AFECR-0.1-DRAFT / parent APRIR-0.1-DRAFT

Correction authority: HUMAN-APPROVAL-028 / baseline 14a1e5cb64e0c63b96214ddd14041920f5b82d7e

Status: **FIREBASE_PILOT_EXTERNAL_CHANGE_AUTHORIZATION_REVIEW**

Review date: 2026-09-02

> REVIEW ONLY. This document authorizes no Firebase/GCP access or mutation, IAM change, Hosted E2E, deployment, Production Write/Pilot, retention execution, or real token/data access.

## Exact Candidate

- Principal: `${PROJECT_NUMBER}-compute@developer.gserviceaccount.com`, only after actual runtime verification.
- Role: `roles/firebaseappcheck.tokenVerifier`.
- Permission: `firebaseappcheck.appCheckTokens.verify`.
- Project: exact owner-approved dedicated Pilot project only.

## Validation

HOSTED-04 first consume succeeds; HOSTED-05 reports alreadyConsumed and is rejected; IAM-denied control returns 503 and zero write

## Rollback

pilot gate OFF, capture evidence, remove only the exact roles/firebaseappcheck.tokenVerifier binding from the exact approved principal

No broader App Check Admin role, project Editor role, or wildcard principal is permitted by this candidate. IAM mutation now: **false**.
