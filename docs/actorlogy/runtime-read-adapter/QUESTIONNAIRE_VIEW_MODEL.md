# Questionnaire ViewModel

> **Development Read Adapter Draft.** Runtime import: **NO**. Runtime render: **NO**. Firebase read/write: **NO**. Submission: **NO**. Production deployment: **NO**. Body Region answered input remains blocked. Composite, risk, and prediction are unauthorized. No real-user data is used. A write path cannot begin before separately authorized Step 2D.

- Adapter: `ARRA-001` / `ARRA-0.1-DRAFT`
- AMR: `AMR-001` / `AMR-1.0-DRAFT`
- ACRDC: `ACRDC-001` / `ACRDC-0.1-DRAFT`
- AQD: `AQD-001` / `AQD-0.1-DRAFT`

| Question | Field | Questionnaire | Section | Order | Control | Production visible |
| --- | --- | --- | --- | --- | --- | --- |
| ASDC-SLP-01 | `sleep_duration_min` | ASDC-Q-0.1 | SLEEP | 1 | INTEGER_STEPPER | false |
| ASDC-SLP-02 | `sleep_quality` | ASDC-Q-0.1 | SLEEP | 2 | ORDINAL_SINGLE_SELECT | false |
| ASDC-FAT-01 | `fatigue_current` | ASDC-Q-0.1 | CURRENT_STATE | 3 | NUMERIC_RATING | false |
| ASDC-PHY-01 | `physical_discomfort_current` | ASDC-Q-0.1 | CURRENT_STATE | 4 | NUMERIC_RATING | false |
| ASDC-PSY-01 | `shooting_related_burden` | ASDC-Q-0.1 | SHOOTING_CONTEXT | 6 | NUMERIC_RATING | false |
| ASDC-GLB-01 | `global_condition_anchor` | ASDC-Q-0.1 | CURRENT_STATE | 5 | NUMERIC_RATING | false |
| ASDC-SUP-01 | `support_request_status` | ASDC-Q-0.1 | SUPPORT | 7 | ENUM_SINGLE_SELECT | false |
| ASDC-PHY-02 | `body_region_events` | ASDC-Q-0.1 | OPTIONAL_DETAILS | 9 | BODY_REGION_SELECTOR | false |
| ASDC-SUP-02 | `preferred_support_timing` | ASDC-Q-0.1 | SUPPORT | 8 | ENUM_SINGLE_SELECT | false |
| ASDC-SUP-03 | `support_request_note` | ASDC-Q-0.1 | OPTIONAL_DETAILS | 10 | OPTIONAL_TEXTAREA | false |
| APEX-LOAD-01 | `perceived_production_load` | APEX-Q-0.1 | EXPOSURE_CONTEXT | 1 | NUMERIC_RATING | false |

Morning and Exposure outputs are separate. Exposure remains `DRAFT_NOT_RUNTIME_AUTHORIZED`; every output has `runtimeRenderable=false`.
