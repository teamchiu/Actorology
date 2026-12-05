# UI-Neutral Control Dictionary

> **Development Questionnaire Draft.** Runtime render: **NO**. Runtime read/write: **NO**. Firestore integration: **NO**. Body Region answered input: **BLOCKED**. Production individual access: **PROHIBITED**. Composite, risk, and prediction use: **NO**. No real-user data may be used. Runtime import cannot begin before separately authorized Step 2C, and write-path work cannot begin before separately authorized Step 2D.

- Definition: `AQD-001` / `AQD-0.1-DRAFT`
- Master Registry: `AMR-001` / `AMR-1.0-DRAFT`
- Runtime contract: `ACRDC-001` / `ACRDC-0.1-DRAFT`
- Morning questionnaire: `ASDC-Q-0.1`
- Exposure questionnaire: `APEX-Q-0.1`

| Control | Type | Min | Max | Step | Allowed values | Max length | Runtime enabled |
| --- | --- | --- | --- | --- | --- | --- | --- |
| control.ASDC-SLP-01 | INTEGER_STEPPER | 0 | 1440 | 1 | - | null | false |
| control.ASDC-SLP-02 | ORDINAL_SINGLE_SELECT | 1 | 5 | 1 | 1, 2, 3, 4, 5 | null | false |
| control.ASDC-FAT-01 | NUMERIC_RATING | 0 | 10 | 1 | - | null | false |
| control.ASDC-PHY-01 | NUMERIC_RATING | 0 | 10 | 1 | - | null | false |
| control.ASDC-PSY-01 | NUMERIC_RATING | 0 | 10 | 1 | - | null | false |
| control.ASDC-GLB-01 | NUMERIC_RATING | 0 | 10 | 1 | - | null | false |
| control.ASDC-SUP-01 | ENUM_SINGLE_SELECT | null | null | null | YES, NO, UNSURE | null | false |
| control.ASDC-PHY-02 | BODY_REGION_SELECTOR | null | null | null | - | null | false |
| control.ASDC-SUP-02 | ENUM_SINGLE_SELECT | null | null | null | AS_SOON_AS_POSSIBLE, DURING_BREAK, AFTER_SHOOT, DISCUSS_WITH_STAFF | null | false |
| control.ASDC-SUP-03 | OPTIONAL_TEXTAREA | null | 500 | null | - | 500 | false |
| control.APEX-LOAD-01 | NUMERIC_RATING | 0 | 10 | 1 | - | null | false |

Controls describe semantics only; they are not React components. Minimum touch target is 44 CSS pixels, keyboard support is required, and slider-only input is prohibited.
