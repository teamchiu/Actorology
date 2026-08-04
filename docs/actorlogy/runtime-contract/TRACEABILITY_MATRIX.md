# Runtime Contract Registry Traceability

> **Development Contract Draft.** Runtime read authorized: **NO**. Runtime write authorized: **NO**. Firestore migration authorized: **NO**. Production deployment authorized: **NO**. Composite authorized: **NO**. Prediction authorized: **NO**. Production individual access is prohibited. No real-user data may be used. Questionnaire runtime work cannot begin before Step 2B authorization, and a write path cannot begin before Step 2D authorization.

- Contract ID: `ACRDC-001`
- Contract version: `ACRDC-0.1-DRAFT`
- Registry: `AMR-1.0-DRAFT`

| Question ID | Field | Questionnaire | Response type | Operational | Production visible |
| --- | --- | --- | --- | --- | --- |
| ASDC-SLP-01 | `sleep_duration_min` | ASDC-Q-0.1 | INTEGER_MINUTES | false | false |
| ASDC-SLP-02 | `sleep_quality` | ASDC-Q-0.1 | ORDINAL_1_5_CANDIDATE | false | false |
| ASDC-FAT-01 | `fatigue_current` | ASDC-Q-0.1 | NUMERIC_RATING_0_10 | false | false |
| ASDC-PHY-01 | `physical_discomfort_current` | ASDC-Q-0.1 | NUMERIC_RATING_0_10 | false | false |
| ASDC-PSY-01 | `shooting_related_burden` | ASDC-Q-0.1 | NUMERIC_RATING_0_10 | false | false |
| ASDC-GLB-01 | `global_condition_anchor` | ASDC-Q-0.1 | NUMERIC_RATING_0_10 | false | false |
| ASDC-SUP-01 | `support_request_status` | ASDC-Q-0.1 | ENUM | true | false |
| ASDC-PHY-02 | `body_region_events` | ASDC-Q-0.1 | MULTI_EVENT_CANDIDATE | false | false |
| ASDC-SUP-02 | `preferred_support_timing` | ASDC-Q-0.1 | ENUM_CANDIDATE | true | false |
| ASDC-SUP-03 | `support_request_note` | ASDC-Q-0.1 | OPTIONAL_TEXT | true | false |
| APEX-LOAD-01 | `perceived_production_load` | APEX-Q-0.1 | NUMERIC_RATING_0_10 | false | false |
