# Canonical Target Inventory

> Synthetic-only compatibility assessment. No real-user or production data was accessed. Migration, writes, deployment, push, and production use are unauthorized. Legacy composites must not be migrated into the canonical contract.

The inventory is derived from the frozen AMR question set, ACRDC authority matrix, AQD presentation state and ARRA boundary. All 11 questions are non-production and runtime controls remain disabled.

| questionId | fieldName | type | range | missingCodes | required | clientWritable | serverOwned | productionVisible | scoreInput | predictionFeature | runtimeAuthorized |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ASDC-SLP-01 | sleep_duration_min | integer | 0..1440 | RC_CANNOT_RECALL,DC_DECLINED,SL_NO_MAIN_SLEEP,TE_TECHNICAL_ERROR,EW_EXPIRED_WINDOW | false | true | false | false | false | false | false |
| ASDC-SLP-02 | sleep_quality | number | 1..5 | DK_DONT_KNOW,DC_DECLINED,SL_NO_MAIN_SLEEP,TE_TECHNICAL_ERROR,EW_EXPIRED_WINDOW | false | true | false | false | false | false | false |
| ASDC-FAT-01 | fatigue_current | number | 0..10 | DK_DONT_KNOW,DC_DECLINED,BS_BUSY_SHOOTING,NT_NO_PRIVATE_TIME,TE_TECHNICAL_ERROR,EW_EXPIRED_WINDOW | false | true | false | false | false | false | false |
| ASDC-PHY-01 | physical_discomfort_current | number | 0..10 | DK_DONT_KNOW,DC_DECLINED,BS_BUSY_SHOOTING,NT_NO_PRIVATE_TIME,TE_TECHNICAL_ERROR,EW_EXPIRED_WINDOW | false | true | false | false | false | false | false |
| ASDC-PSY-01 | shooting_related_burden | number | 0..10 | DK_DONT_KNOW,DC_DECLINED,BS_BUSY_SHOOTING,NT_NO_PRIVATE_TIME,TE_TECHNICAL_ERROR,EW_EXPIRED_WINDOW | false | true | false | false | false | false | false |
| ASDC-GLB-01 | global_condition_anchor | number | 0..10 | DK_DONT_KNOW,DC_DECLINED,BS_BUSY_SHOOTING,NT_NO_PRIVATE_TIME,TE_TECHNICAL_ERROR,EW_EXPIRED_WINDOW | false | true | false | false | false | false | false |
| ASDC-SUP-01 | support_request_status | string | enum/event contract | DC_DECLINED,NT_NO_PRIVATE_TIME,TE_TECHNICAL_ERROR,EW_EXPIRED_WINDOW | false | true | false | false | false | false | false |
| ASDC-PHY-02 | body_region_events | body_region_event[] | enum/event contract | NA_NOT_APPLICABLE,DC_DECLINED,NT_NO_PRIVATE_TIME,TE_TECHNICAL_ERROR,EW_EXPIRED_WINDOW | false | true | false | false | false | false | false |
| ASDC-SUP-02 | preferred_support_timing | string | enum/event contract | NA_NOT_APPLICABLE,DK_DONT_KNOW,DC_DECLINED,NT_NO_PRIVATE_TIME,TE_TECHNICAL_ERROR,EW_EXPIRED_WINDOW | false | true | false | false | false | false | false |
| ASDC-SUP-03 | support_request_note | string | max 500 | NA_NOT_APPLICABLE,DC_DECLINED,NT_NO_PRIVATE_TIME,TE_TECHNICAL_ERROR,EW_EXPIRED_WINDOW,OT_OTHER | false | true | false | false | false | false | false |
| APEX-LOAD-01 | perceived_production_load | number | 0..10 | NS_NOT_SCHEDULED,DK_DONT_KNOW,RC_CANNOT_RECALL,DC_DECLINED,TE_TECHNICAL_ERROR,EW_EXPIRED_WINDOW,PD_PRODUCTION_DAY_CHANGED | false | true | false | false | false | false | false |
