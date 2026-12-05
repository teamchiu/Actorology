# Question Compatibility Matrix

> Synthetic-only compatibility assessment. No real-user or production data was accessed. Migration, writes, deployment, push, and production use are unauthorized. Legacy composites must not be migrated into the canonical contract.

Question-level results preserve ASDC 10 + APEX 1. APEX remains a separate exposure questionnaire draft.

| questionId | canonicalField | legacyFields | classifications | runtimeAuthorized |
| --- | --- | --- | --- | --- |
| ASDC-SLP-01 | sleep_duration_min | sleepDuration | BLOCKED_UNSAFE_MAPPING | false |
| ASDC-SLP-02 | sleep_quality | sleepQuality | SEMANTIC_REVIEW_REQUIRED | false |
| ASDC-FAT-01 | fatigue_current | fatigue | SEMANTIC_REVIEW_REQUIRED | false |
| ASDC-PHY-01 | physical_discomfort_current | muscleSoreness, discomfortIntensity | SEMANTIC_REVIEW_REQUIRED, SEMANTIC_REVIEW_REQUIRED | false |
| ASDC-PSY-01 | shooting_related_burden | mentalTension | BLOCKED_UNSAFE_MAPPING | false |
| ASDC-GLB-01 | global_condition_anchor | perceivedRecovery, energyLevel | BLOCKED_UNSAFE_MAPPING, BLOCKED_UNSAFE_MAPPING | false |
| ASDC-SUP-01 | support_request_status | none | CANONICAL_ONLY | false |
| ASDC-PHY-02 | body_region_events | focusArea, customFocusArea | BLOCKED_UNSAFE_MAPPING, BLOCKED_UNSAFE_MAPPING | false |
| ASDC-SUP-02 | preferred_support_timing | none | CANONICAL_ONLY | false |
| ASDC-SUP-03 | support_request_note | none | CANONICAL_ONLY | false |
| APEX-LOAD-01 | perceived_production_load | sceneDemand | BLOCKED_UNSAFE_MAPPING | false |
