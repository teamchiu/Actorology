# Question and Field Dictionary

> Status: **Development Master Draft**. This registry records candidate contracts only. It does not establish actual validation, runtime migration, composite or prediction authority, production individual access, or Firebase record changes. Scale statuses remain explicit. Service processing and research use require separate authorization and consent. Legacy aliases do not authorize migration.

| Question | Field | Construct | Response type | Higher means | Recall | Validation | Score input | Production visible |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ASDC-SLP-01 | sleep_duration_min | SLP-DUR | INTEGER_MINUTES | NON_MONOTONIC | MOST_RECENT_MAIN_SLEEP | PILOT_CANDIDATE | false | false |
| ASDC-SLP-02 | sleep_quality | SLP-QLT | ORDINAL_1_5_CANDIDATE | BETTER | MOST_RECENT_MAIN_SLEEP | COGNITIVE_TEST_REQUIRED | false | false |
| ASDC-FAT-01 | fatigue_current | FAT-CUR | NUMERIC_RATING_0_10 | WORSE | NOW | COGNITIVE_TEST_REQUIRED | false | false |
| ASDC-PHY-01 | physical_discomfort_current | PHY-DIS | NUMERIC_RATING_0_10 | WORSE | NOW | COGNITIVE_TEST_REQUIRED | false | false |
| ASDC-PSY-01 | shooting_related_burden | PSY-BUR | NUMERIC_RATING_0_10 | WORSE | NOW_CONSIDERING_TODAYS_SHOOT | CONTENT_REVIEW_REQUIRED | false | false |
| ASDC-GLB-01 | global_condition_anchor | GLB-CON | NUMERIC_RATING_0_10 | BETTER | NOW | VALIDATION_ANCHOR | false | false |
| ASDC-SUP-01 | support_request_status | SUP-REQ | ENUM | NOT_SCORED | TODAY | OPERATIONAL_ONLY | false | false |
| ASDC-PHY-02 | body_region_events | PHY-DIS | MULTI_EVENT_CANDIDATE | NOT_SCORED | NOW | CONTENT_REVIEW_REQUIRED | false | false |
| ASDC-SUP-02 | preferred_support_timing | SUP-REQ | ENUM_CANDIDATE | NOT_SCORED | TODAY | OPERATIONAL_ONLY | false | false |
| ASDC-SUP-03 | support_request_note | SUP-REQ | OPTIONAL_TEXT | NOT_SCORED | TODAY | OPERATIONAL_ONLY | false | false |
| APEX-LOAD-01 | perceived_production_load | PEX-LOAD | NUMERIC_RATING_0_10 | GREATER_LOAD | ENTIRE_PRODUCTION_DAY | RESEARCH_EXTENSION | false | false |

Wording and anchors are candidate contracts and require their stated review or validation gate.
