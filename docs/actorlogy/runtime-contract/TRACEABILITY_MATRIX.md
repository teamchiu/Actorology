# Runtime Contract Registry Traceability

> Status: **Static Contract Only**. No Runtime UI, Firestore, Rules, endpoint, migration, deployment, production access, or real-user data use is authorized.

| Question ID | Field | Response type | Questionnaire | Validation | Operational event |
| --- | --- | --- | --- | --- | --- |
| ASDC-SLP-01 | `sleep_duration_min` | INTEGER_MINUTES | ASDC-Q-0.1 | PILOT_CANDIDATE | false |
| ASDC-SLP-02 | `sleep_quality` | ORDINAL_1_5_CANDIDATE | ASDC-Q-0.1 | COGNITIVE_TEST_REQUIRED | false |
| ASDC-FAT-01 | `fatigue_current` | NUMERIC_RATING_0_10 | ASDC-Q-0.1 | COGNITIVE_TEST_REQUIRED | false |
| ASDC-PHY-01 | `physical_discomfort_current` | NUMERIC_RATING_0_10 | ASDC-Q-0.1 | COGNITIVE_TEST_REQUIRED | false |
| ASDC-PSY-01 | `shooting_related_burden` | NUMERIC_RATING_0_10 | ASDC-Q-0.1 | CONTENT_REVIEW_REQUIRED | false |
| ASDC-GLB-01 | `global_condition_anchor` | NUMERIC_RATING_0_10 | ASDC-Q-0.1 | VALIDATION_ANCHOR | false |
| ASDC-SUP-01 | `support_request_status` | ENUM | ASDC-Q-0.1 | OPERATIONAL_ONLY | true |
| ASDC-PHY-02 | `body_region_events` | MULTI_EVENT_CANDIDATE | ASDC-Q-0.1 | CONTENT_REVIEW_REQUIRED | false |
| ASDC-SUP-02 | `preferred_support_timing` | ENUM_CANDIDATE | ASDC-Q-0.1 | OPERATIONAL_ONLY | true |
| ASDC-SUP-03 | `support_request_note` | OPTIONAL_TEXT | ASDC-Q-0.1 | OPERATIONAL_ONLY | true |
| APEX-LOAD-01 | `perceived_production_load` | NUMERIC_RATING_0_10 | APEX-Q-0.1 | RESEARCH_EXTENSION | false |

Every pair is checked against the unchanged AMR source by `npm run runtime-contract:validate`.
