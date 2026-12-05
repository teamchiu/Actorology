# Body Region Event Draft

> **Development Contract Draft.** Runtime read authorized: **NO**. Runtime write authorized: **NO**. Firestore migration authorized: **NO**. Production deployment authorized: **NO**. Composite authorized: **NO**. Prediction authorized: **NO**. Production individual access is prohibited. No real-user data may be used. Questionnaire runtime work cannot begin before Step 2B authorization, and a write path cannot begin before Step 2D authorization.

- Contract ID: `ACRDC-001`
- Contract version: `ACRDC-0.1-DRAFT`
- Registry: `AMR-1.0-DRAFT`

`ABR-DICT-0.1` is the required dictionary version, but the approved Registry currently publishes no region-code list. The closed approved set is therefore empty: arbitrary strings, diagnoses, diseases, shooting-eligibility terms, and `INJURY_ACL` are rejected. An empty array means reviewed with no region selected; omission means optional input not provided; a `MISSING` event records explicit missingness. Event IDs and region/laterality pairs must be unique. Production read is false.
