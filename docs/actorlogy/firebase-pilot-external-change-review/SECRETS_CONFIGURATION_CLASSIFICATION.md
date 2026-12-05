# Secrets and Configuration Classification

AFECR-001 / AFECR-0.1-DRAFT / parent APRIR-0.1-DRAFT

Correction authority: HUMAN-APPROVAL-028 / baseline 14a1e5cb64e0c63b96214ddd14041920f5b82d7e

Status: **FIREBASE_PILOT_EXTERNAL_CHANGE_AUTHORIZATION_REVIEW**

Review date: 2026-09-02

> REVIEW ONLY. This document authorizes no Firebase/GCP access or mutation, IAM change, Hosted E2E, deployment, Production Write/Pilot, retention execution, or real token/data access.

| item | class | rule |
| --- | --- | --- |
| VITE_FIREBASE_API_KEY/authDomain/storageBucket/messagingSenderId | PUBLIC_CLIENT_CONFIG | approved project values; not credentials; may appear in built client |
| VITE_FIREBASE_PROJECT_ID and VITE_FIREBASE_APP_ID | FIREBASE_RESOURCE_IDENTITY | must exactly match owner-approved Pilot identities |
| VITE_FIREBASE_APP_CHECK_SITE_KEY | PUBLIC_CLIENT_CONFIG | provider site key only; provider secret never in client or repository |
| VITE_API_BASE_URL and approved HTTPS origins | PUBLIC_CLIENT_CONFIG | exact allowlisted validation/Pilot origin |
| ACTOROLOGY_* gate booleans and environment markers | SERVER_NON_SECRET_CONFIG | server-owned; default false; no client authority |
| reCAPTCHA provider secret and synthetic account credentials | SERVER_SECRET | managed secret/config service only; never repository, client build, logs or artifacts |
| roles/firebaseappcheck.tokenVerifier binding | IAM_BINDING | exact verified principal and approved Pilot project only |
| project ID/number, Web App ID, Hosting site, bucket, database | FIREBASE_RESOURCE_IDENTITY | owner-approved receipt; never infer from existing CLI alias |
| monitoring notification endpoint/contact secret | SERVER_SECRET | external secret store; evidence stores delivery receipt only |

Only five classifications are allowed: PUBLIC_CLIENT_CONFIG, SERVER_NON_SECRET_CONFIG, SERVER_SECRET, IAM_BINDING and FIREBASE_RESOURCE_IDENTITY. No secret value, real token, credential or notification endpoint was read or recorded.
