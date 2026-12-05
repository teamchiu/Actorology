# Region and Location Decision

AFECR-001 / AFECR-0.1-DRAFT / parent APRIR-0.1-DRAFT

Correction authority: HUMAN-APPROVAL-028 / baseline 14a1e5cb64e0c63b96214ddd14041920f5b82d7e

Status: **FIREBASE_PILOT_EXTERNAL_CHANGE_AUTHORIZATION_REVIEW**

Review date: 2026-09-02

> REVIEW ONLY. This document authorizes no Firebase/GCP access or mutation, IAM change, Hosted E2E, deployment, Production Write/Pilot, retention execution, or real token/data access.

| field | value |
| --- | --- |
| functionsGeneration | GEN2 |
| functionsRegion | asia-northeast3 |
| functionsEvidence | functions/src/index.ts onRequest from firebase-functions/v2/https with region asia-northeast3; firebase.json hosting rewrite region asia-northeast3 |
| firestoreRepositoryLocation | asia-northeast3 |
| firestoreRepositoryEvidence | firebase.json firestore.location |
| firestoreActualCloudLocation | UNVERIFIED_NO_PROJECT_ACCESS |
| decision | CANDIDATE_PIN_ASIA_NORTHEAST3_REQUIRES_OWNER_CONFIRMATION_BEFORE_IRREVERSIBLE_DATABASE_CREATION |
| stopCondition | STOP_IF_APPROVED_PROJECT_CANNOT_USE_ASIA_NORTHEAST3_OR_EXISTING_DATABASE_LOCATION_DIFFERS |

The Repository candidate is `asia-northeast3` for both Gen2 Functions and the default Firestore database. The actual cloud database location was not queried. Database creation must STOP if the owner-approved project cannot satisfy the location decision or already has a different immutable location.
