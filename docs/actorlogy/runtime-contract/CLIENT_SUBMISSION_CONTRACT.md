# Client Submission Contract

> **Development Contract Draft.** Runtime read authorized: **NO**. Runtime write authorized: **NO**. Firestore migration authorized: **NO**. Production deployment authorized: **NO**. Composite authorized: **NO**. Prediction authorized: **NO**. Production individual access is prohibited. No real-user data may be used. Questionnaire runtime work cannot begin before Step 2B authorization, and a write path cannot begin before Step 2D authorization.

- Contract ID: `ACRDC-001`
- Contract version: `ACRDC-0.1-DRAFT`
- Registry: `AMR-1.0-DRAFT`

The client may submit only client-owned payload data. `requestedProjectId` is an untrusted claim. For idempotency it supplies `productionDayKey`, `questionnaireVersion`, and `idempotencyKey`; it never supplies `authenticatedActorId` or `verifiedProjectId`. Server authority, identity, consent, verification, record ID, and timestamps are rejected.
