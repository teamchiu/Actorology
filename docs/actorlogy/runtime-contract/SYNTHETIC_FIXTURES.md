# Synthetic Fixtures

> **Development Contract Draft.** Runtime read authorized: **NO**. Runtime write authorized: **NO**. Firestore migration authorized: **NO**. Production deployment authorized: **NO**. Composite authorized: **NO**. Prediction authorized: **NO**. Production individual access is prohibited. No real-user data may be used. Questionnaire runtime work cannot begin before Step 2B authorization, and a write path cannot begin before Step 2D authorization.

- Contract ID: `ACRDC-001`
- Contract version: `ACRDC-0.1-DRAFT`
- Registry: `AMR-1.0-DRAFT`

Fixtures are synthetic-only wrappers containing `metadata` and `document`. Valid fixtures declare `expectedValid: true`; invalid fixtures pin `expectedErrorCode` and `expectedRule`. Coverage includes required morning answers, `SL_NO_MAIN_SLEEP`, optional missingness, support YES/NO/UNSURE, minimal body semantics, idempotency equivalence, server authority, closed objects, Registry pairs, ranges, prohibited outcomes, clinical fields, and verification failures.
