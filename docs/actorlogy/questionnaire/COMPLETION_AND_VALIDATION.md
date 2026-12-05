# Local Completion and Validation

> **Development Questionnaire Draft.** Runtime render: **NO**. Runtime read/write: **NO**. Firestore integration: **NO**. Body Region answered input: **BLOCKED**. Production individual access: **PROHIBITED**. Composite, risk, and prediction use: **NO**. No real-user data may be used. Runtime import cannot begin before separately authorized Step 2C, and write-path work cannot begin before separately authorized Step 2D.

- Definition: `AQD-001` / `AQD-0.1-DRAFT`
- Master Registry: `AMR-001` / `AMR-1.0-DRAFT`
- Runtime contract: `ACRDC-001` / `ACRDC-0.1-DRAFT`
- Morning questionnaire: `ASDC-Q-0.1`
- Exposure questionnaire: `APEX-Q-0.1`

Allowed local states are `NOT_STARTED`, `IN_PROGRESS`, `READY_FOR_SUBMISSION`, `BLOCKED_BY_REQUIRED_RESPONSE`, `COMPLETED_LOCALLY_NOT_SUBMITTED`. Server states `SUBMITTED`, `SERVER_ACCEPTED`, `SAVED` are explicitly excluded. AMR currently declares zero required-for-submission questions, so AQD does not invent mandatory items.

| Error code | Message key |
| --- | --- |
| REQUIRED_RESPONSE_MISSING | `undefined` |
| VALUE_OUT_OF_RANGE | `undefined` |
| VALUE_TYPE_INVALID | `undefined` |
| QUESTION_FIELD_MISMATCH | `undefined` |
| MISSING_CODE_NOT_ALLOWED | `undefined` |
| ANSWERED_AND_MISSING_CONFLICT | `undefined` |
| UNKNOWN_QUESTION | `undefined` |
| UNKNOWN_FIELD | `undefined` |
| BODY_REGION_DICTIONARY_UNAVAILABLE | `undefined` |
| TEXT_TOO_LONG | `undefined` |
| UNSUPPORTED_VISIBILITY_RULE | `undefined` |
| LOCALIZATION_MISSING | `undefined` |
