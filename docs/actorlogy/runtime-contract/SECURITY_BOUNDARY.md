# Runtime Contract Security Boundary

> Status: **Static Contract Only**. No Runtime UI, Firestore, Rules, endpoint, migration, deployment, production access, or real-user data use is authorized.

| Field | Authority | Client writable |
| --- | --- | --- |
| `requestedProjectId` | CLIENT_CLAIM_UNTRUSTED_SERVER_VERIFIED | true |
| `clientSubmittedAt` | CLIENT_METADATA_NOT_SERVER_TIME | true |
| `actorId` | SERVER_FROM_FIREBASE_AUTH | false |
| `projectId` | SERVER_AFTER_MEMBERSHIP_VERIFICATION | false |
| `consentVerified` | SERVER_AFTER_SERVICE_CONSENT_VERIFICATION | false |
| `membershipVerified` | SERVER_AFTER_PROJECT_MEMBERSHIP_VERIFICATION | false |
| `receivedAt` | SERVER_TIMESTAMP | false |
| `recordId` | SERVER_ASSIGNED | false |

Client identity, role, email, consent assertions, server timestamps, and record IDs are rejected. `requestedProjectId` is an untrusted routing claim and must be verified by the server before `projectId` is assigned. Sensitive free text is synthetic-only in fixtures and must never enter analytics or error payloads.
