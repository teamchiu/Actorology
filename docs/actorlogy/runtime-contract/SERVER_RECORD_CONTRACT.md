# Server Record Contract

> **Development Contract Draft.** Runtime read authorized: **NO**. Runtime write authorized: **NO**. Firestore migration authorized: **NO**. Production deployment authorized: **NO**. Composite authorized: **NO**. Prediction authorized: **NO**. Production individual access is prohibited. No real-user data may be used. Questionnaire runtime work cannot begin before Step 2B authorization, and a write path cannot begin before Step 2D authorization.

- Contract ID: `ACRDC-001`
- Contract version: `ACRDC-0.1-DRAFT`
- Registry: `AMR-1.0-DRAFT`

The server owns `recordId` (policy `OPAQUE_SERVER_ID`), `authenticatedActorId`, `verifiedProjectId`, `receivedAt`, and the complete verification object. Authentication, actor role, approval status, project membership, and service consent must all be verified true. `serviceConsentVersion` and `verificationPerformedAt` are mandatory. This statically preserves Step 0.5 consent semantics without changing an endpoint. Replacement and revision are `NOT_AUTHORIZED`.
