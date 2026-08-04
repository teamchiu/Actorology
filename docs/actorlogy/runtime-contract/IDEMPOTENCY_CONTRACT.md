# Idempotency Contract

> **Development Contract Draft.** Runtime read authorized: **NO**. Runtime write authorized: **NO**. Firestore migration authorized: **NO**. Production deployment authorized: **NO**. Composite authorized: **NO**. Prediction authorized: **NO**. Production individual access is prohibited. No real-user data may be used. Questionnaire runtime work cannot begin before Step 2B authorization, and a write path cannot begin before Step 2D authorization.

- Contract ID: `ACRDC-001`
- Contract version: `ACRDC-0.1-DRAFT`
- Registry: `AMR-1.0-DRAFT`

The logical key is `authenticatedActorId + verifiedProjectId + productionDayKey + questionnaireVersion + idempotencyKey`. The actor and verified project are assigned by the server. The client supplies the day, questionnaire version, key, and an untrusted project claim. The key is 16–128 characters from the restricted `A-Z a-z 0-9 . _ : -` set. The same five-part scope identifies the same logical submission; different actors or projects remain isolated. Replacement and revision are not authorized.
