# productions/{productionId}.endedAt Authority Review

AFECR-001 / AFECR-0.1-DRAFT / parent APRIR-0.1-DRAFT

Status: **FIREBASE_PILOT_EXTERNAL_CHANGE_AUTHORIZATION_REVIEW**

Review date: 2026-09-01

> REVIEW ONLY. This document authorizes no Firebase/GCP access or mutation, IAM change, Hosted E2E, deployment, Production Write/Pilot, retention execution, or real token/data access.

| field | value |
| --- | --- |
| field | productions/{productionId}.endedAt |
| actualSource | NONE_IN_CURRENT_RUNTIME |
| actualType | UNDEFINED |
| actualWriter | NONE |
| actualTimezoneContract | NONE |
| nullHandling | UNDEFINED |
| reopenHandling | UNDEFINED |
| correctionHandling | UNDEFINED |
| repositoryEvidence | functions/src/routes/admin.ts production creation writes title/status/createdAt/updatedAt only; functions/src/pilotReadiness/retentionJob.ts accepts endedAt as caller input but does not load productions; no archive/reopen production route found |
| result | UNRESOLVED_BLOCKER |
| futureResolutionCandidate | server-authored Firestore Timestamp on audited active-to-archived transition; UTC instant; null/absent means not eligible; reopen/correction requires immutable audit evidence and separate contract authorization |
| contractChangeNow | false |

The local retention function accepts caller-supplied `endedAt`; it does not establish Firestore lifecycle authority. Production creation writes no `endedAt`, and no archive/reopen/correction writer exists. Result: **UNRESOLVED_BLOCKER**. The future resolution text is a candidate only; no contract or runtime was changed.
