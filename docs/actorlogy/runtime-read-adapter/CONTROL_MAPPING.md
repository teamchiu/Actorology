# Control Mapping

> **Development Read Adapter Draft.** Runtime import: **NO**. Runtime render: **NO**. Firebase read/write: **NO**. Submission: **NO**. Production deployment: **NO**. Body Region answered input remains blocked. Composite, risk, and prediction are unauthorized. No real-user data is used. A write path cannot begin before separately authorized Step 2D.

- Adapter: `ARRA-001` / `ARRA-0.1-DRAFT`
- AMR: `AMR-001` / `AMR-1.0-DRAFT`
- ACRDC: `ACRDC-001` / `ACRDC-0.1-DRAFT`
- AQD: `AQD-001` / `AQD-0.1-DRAFT`

| Control | Value type | Min | Max | Step | Allowed values | Max length |
| --- | --- | --- | --- | --- | --- | --- |
| INTEGER_STEPPER | integer | 0 | 1440 | 1 | - | null |
| ORDINAL_SINGLE_SELECT | integer | 1 | 5 | 1 | 1, 2, 3, 4, 5 | null |
| NUMERIC_RATING | number | 0 | 10 | 1 | - | null |
| NUMERIC_RATING | number | 0 | 10 | 1 | - | null |
| NUMERIC_RATING | number | 0 | 10 | 1 | - | null |
| NUMERIC_RATING | number | 0 | 10 | 1 | - | null |
| ENUM_SINGLE_SELECT | string | null | null | null | YES, NO, UNSURE | null |
| BODY_REGION_SELECTOR | body_region_event | null | null | null | - | null |
| ENUM_SINGLE_SELECT | string | null | null | null | AS_SOON_AS_POSSIBLE, DURING_BREAK, AFTER_SHOOT, DISCUSS_WITH_STAFF | null |
| OPTIONAL_TEXTAREA | string | null | 500 | null | - | 500 |
| NUMERIC_RATING | number | 0 | 10 | 1 | - | null |

Controls are UI-neutral values, never React components or JSX. Range, step, enum, and text length are copied from frozen AQD/AMR.
