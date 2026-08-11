# Error Contract

> **Development Read Adapter Draft.** Runtime import: **NO**. Runtime render: **NO**. Firebase read/write: **NO**. Submission: **NO**. Production deployment: **NO**. Body Region answered input remains blocked. Composite, risk, and prediction are unauthorized. No real-user data is used. A write path cannot begin before separately authorized Step 2D.

- Adapter: `ARRA-001` / `ARRA-0.1-DRAFT`
- AMR: `AMR-001` / `AMR-1.0-DRAFT`
- ACRDC: `ACRDC-001` / `ACRDC-0.1-DRAFT`
- AQD: `AQD-001` / `AQD-0.1-DRAFT`

| Error code | Rule | Privacy-safe message |
| --- | --- | --- |
| UNSUPPORTED_LOCALE | EXPLICIT_KO_EN_ONLY | The requested locale is not supported. |
| QUESTIONNAIRE_NOT_FOUND | FROZEN_QUESTIONNAIRE_VERSION | The requested questionnaire is not available. |
| QUESTION_FIELD_MISMATCH | AMR_QUESTION_FIELD_PAIR | The question and field pair is invalid. |
| UNKNOWN_QUESTION | AMR_QUESTION_ID | The question is not registered. |
| UNKNOWN_FIELD | AMR_FIELD_NAME | The field is not registered. |
| INVALID_LOCAL_RESPONSE | ACRDC_LOCAL_RESPONSE_UNION | The local response is invalid. |
| LOCALIZATION_MISSING | EXACT_LOCALE_COPY_REQUIRED | Required localized copy is unavailable. |
| SYSTEM_MISSING_EXPOSED | ACTOR_SELECTABLE_MISSING_ONLY | The missing option is not actor-selectable. |
| BODY_REGION_DICTIONARY_UNAVAILABLE | BODY_REGION_ANSWERED_BLOCKED | Body-region answered input is unavailable. |
| BODY_REGION_CONTROL_ENABLED | BODY_REGION_CONTROL_DISABLED | Body-region control must remain disabled. |
| PRODUCTION_VISIBILITY_VIOLATION | PRODUCTION_VISIBILITY_FALSE | Production visibility is prohibited. |
| SCORE_HOOK_DETECTED | NO_SCORE_READINESS_RISK_HOOK | Score, readiness, recovery, and risk hooks are prohibited. |
| PREDICTION_HOOK_DETECTED | NO_PREDICTION_HOOK | Prediction hooks are prohibited. |
| FOCUS_ORDER_INVALID | FOCUS_ORDER_UNIQUE_ALIGNED | Focus order is invalid. |
| CONTROL_CONTRACT_MISMATCH | AQD_AMR_CONTROL_PARITY | The control contract does not match its frozen source. |
| FROZEN_SOURCE_VERSION_MISMATCH | AMR_ACRDC_AQD_VERSION_PIN | A frozen source version does not match the adapter pin. |

Errors expose no PII and no stack traces in user-facing messages. Invalid fixtures pin exact primary code and rule.
