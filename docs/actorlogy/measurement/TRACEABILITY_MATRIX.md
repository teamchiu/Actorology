# Traceability Matrix

> Status: **Development Master Draft**. This registry records candidate contracts only. It does not establish actual validation, runtime migration, composite or prediction authority, production individual access, or Firebase record changes. Scale statuses remain explicit. Service processing and research use require separate authorization and consent. Legacy aliases do not authorize migration.

| Question | Construct | Field | Wording | Scale | Missing | Calculation | Dashboard | Validation | Analysis | Publication | App | Test |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ASDC-SLP-01 | SLP-DUR | sleep_duration_min | ASDC-Q-0.1 | INTEGER_MINUTES | EXPLICIT_MISSING_CODES | NOT_AUTHORIZED | NOT_IMPLEMENTED | VALIDATION_REQUIRED | sleep_duration_min | NOT_AUTHORIZED | NOT_IMPLEMENTED | masterRegistry.test.ts |
| ASDC-SLP-02 | SLP-QLT | sleep_quality | ASDC-Q-0.1 | ORDINAL_1_5_CANDIDATE | EXPLICIT_MISSING_CODES | NOT_AUTHORIZED | NOT_IMPLEMENTED | VALIDATION_REQUIRED | sleep_quality | NOT_AUTHORIZED | NOT_IMPLEMENTED | masterRegistry.test.ts |
| ASDC-FAT-01 | FAT-CUR | fatigue_current | ASDC-Q-0.1 | NUMERIC_RATING_0_10 | EXPLICIT_MISSING_CODES | NOT_AUTHORIZED | NOT_IMPLEMENTED | VALIDATION_REQUIRED | fatigue_current | NOT_AUTHORIZED | NOT_IMPLEMENTED | masterRegistry.test.ts |
| ASDC-PHY-01 | PHY-DIS | physical_discomfort_current | ASDC-Q-0.1 | NUMERIC_RATING_0_10 | EXPLICIT_MISSING_CODES | NOT_AUTHORIZED | NOT_IMPLEMENTED | VALIDATION_REQUIRED | physical_discomfort_current | NOT_AUTHORIZED | NOT_IMPLEMENTED | masterRegistry.test.ts |
| ASDC-PSY-01 | PSY-BUR | shooting_related_burden | ASDC-Q-0.1 | NUMERIC_RATING_0_10 | EXPLICIT_MISSING_CODES | NOT_AUTHORIZED | NOT_IMPLEMENTED | VALIDATION_REQUIRED | shooting_related_burden | NOT_AUTHORIZED | NOT_IMPLEMENTED | masterRegistry.test.ts |
| ASDC-GLB-01 | GLB-CON | global_condition_anchor | ASDC-Q-0.1 | NUMERIC_RATING_0_10 | EXPLICIT_MISSING_CODES | NOT_AUTHORIZED | NOT_IMPLEMENTED | VALIDATION_REQUIRED | global_condition_anchor | NOT_AUTHORIZED | NOT_IMPLEMENTED | masterRegistry.test.ts |
| ASDC-SUP-01 | SUP-REQ | support_request_status | ASDC-Q-0.1 | ENUM | EXPLICIT_MISSING_CODES | NOT_APPLICABLE | NOT_IMPLEMENTED | VALIDATION_REQUIRED | support_request_status | NOT_AUTHORIZED | NOT_IMPLEMENTED | masterRegistry.test.ts |
| ASDC-PHY-02 | PHY-DIS | body_region_events | ASDC-Q-0.1 | MULTI_EVENT_CANDIDATE | EXPLICIT_MISSING_CODES | NOT_APPLICABLE | NOT_IMPLEMENTED | VALIDATION_REQUIRED | body_region_events | NOT_AUTHORIZED | NOT_IMPLEMENTED | masterRegistry.test.ts |
| ASDC-SUP-02 | SUP-REQ | preferred_support_timing | ASDC-Q-0.1 | ENUM_CANDIDATE | EXPLICIT_MISSING_CODES | NOT_APPLICABLE | NOT_IMPLEMENTED | VALIDATION_REQUIRED | preferred_support_timing | NOT_AUTHORIZED | NOT_IMPLEMENTED | masterRegistry.test.ts |
| ASDC-SUP-03 | SUP-REQ | support_request_note | ASDC-Q-0.1 | OPTIONAL_TEXT | EXPLICIT_MISSING_CODES | NOT_APPLICABLE | NOT_IMPLEMENTED | VALIDATION_REQUIRED | support_request_note | NOT_AUTHORIZED | NOT_IMPLEMENTED | masterRegistry.test.ts |
| APEX-LOAD-01 | PEX-LOAD | perceived_production_load | APEX-Q-0.1 | NUMERIC_RATING_0_10 | EXPLICIT_MISSING_CODES | NOT_AUTHORIZED | NOT_IMPLEMENTED | VALIDATION_REQUIRED | perceived_production_load | NOT_AUTHORIZED | NOT_IMPLEMENTED | masterRegistry.test.ts |

`NOT_IMPLEMENTED`, `NOT_AUTHORIZED`, `VALIDATION_REQUIRED`, and `NOT_APPLICABLE` are explicit states, not missing documentation.
