# Section and Order Contract

> **Development Questionnaire Draft.** Runtime render: **NO**. Runtime read/write: **NO**. Firestore integration: **NO**. Body Region answered input: **BLOCKED**. Production individual access: **PROHIBITED**. Composite, risk, and prediction use: **NO**. No real-user data may be used. Runtime import cannot begin before separately authorized Step 2C, and write-path work cannot begin before separately authorized Step 2D.

- Definition: `AQD-001` / `AQD-0.1-DRAFT`
- Master Registry: `AMR-001` / `AMR-1.0-DRAFT`
- Runtime contract: `ACRDC-001` / `ACRDC-0.1-DRAFT`
- Morning questionnaire: `ASDC-Q-0.1`
- Exposure questionnaire: `APEX-Q-0.1`

| Question | Field | Version | Section | Display order | Control | Visibility | Required |
| --- | --- | --- | --- | --- | --- | --- | --- |
| ASDC-SLP-01 | `sleep_duration_min` | ASDC-Q-0.1 | SLEEP | 1 | INTEGER_STEPPER | ALWAYS | false |
| ASDC-SLP-02 | `sleep_quality` | ASDC-Q-0.1 | SLEEP | 2 | ORDINAL_SINGLE_SELECT | ALWAYS | false |
| ASDC-FAT-01 | `fatigue_current` | ASDC-Q-0.1 | CURRENT_STATE | 3 | NUMERIC_RATING | ALWAYS | false |
| ASDC-PHY-01 | `physical_discomfort_current` | ASDC-Q-0.1 | CURRENT_STATE | 4 | NUMERIC_RATING | ALWAYS | false |
| ASDC-PSY-01 | `shooting_related_burden` | ASDC-Q-0.1 | SHOOTING_CONTEXT | 6 | NUMERIC_RATING | ALWAYS | false |
| ASDC-GLB-01 | `global_condition_anchor` | ASDC-Q-0.1 | CURRENT_STATE | 5 | NUMERIC_RATING | ALWAYS | false |
| ASDC-SUP-01 | `support_request_status` | ASDC-Q-0.1 | SUPPORT | 7 | ENUM_SINGLE_SELECT | ALWAYS | false |
| ASDC-PHY-02 | `body_region_events` | ASDC-Q-0.1 | OPTIONAL_DETAILS | 9 | BODY_REGION_SELECTOR | ALWAYS | false |
| ASDC-SUP-02 | `preferred_support_timing` | ASDC-Q-0.1 | SUPPORT | 8 | ENUM_SINGLE_SELECT | ALWAYS | false |
| ASDC-SUP-03 | `support_request_note` | ASDC-Q-0.1 | OPTIONAL_DETAILS | 10 | OPTIONAL_TEXTAREA | ALWAYS | false |
| APEX-LOAD-01 | `perceived_production_load` | APEX-Q-0.1 | EXPOSURE_CONTEXT | 1 | NUMERIC_RATING | ALWAYS | false |

Question IDs, display orders, and focus orders are unique within each questionnaire. Display and focus order align. No new conditional skip logic is introduced.
