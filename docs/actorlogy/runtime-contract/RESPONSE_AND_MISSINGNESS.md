# Response and Missingness

> **Development Contract Draft.** Runtime read authorized: **NO**. Runtime write authorized: **NO**. Firestore migration authorized: **NO**. Production deployment authorized: **NO**. Composite authorized: **NO**. Prediction authorized: **NO**. Production individual access is prohibited. No real-user data may be used. Questionnaire runtime work cannot begin before Step 2B authorization, and a write path cannot begin before Step 2D authorization.

- Contract ID: `ACRDC-001`
- Contract version: `ACRDC-0.1-DRAFT`
- Registry: `AMR-1.0-DRAFT`

Every response is an explicit `ANSWERED` or `MISSING` union. `ANSWERED` requires exactly a value; `MISSING` requires exactly a Registry-approved missing code. Zero and `NO` are answers, never missingness. Question ID, field name, questionnaire version, type, range, step, and missing codes are validated against the unchanged Master Registry.
