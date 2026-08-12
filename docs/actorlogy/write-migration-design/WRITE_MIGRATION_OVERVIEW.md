# Write Migration Overview

> DESIGN ONLY. WRITE EXECUTION NOT AUTHORIZED. MIGRATION NOT AUTHORIZED. BACKFILL NOT AUTHORIZED. DEPLOYMENT NOT AUTHORIZED. PRODUCTION DATA ACCESS NOT AUTHORIZED.

AWMD-001 AWMD-0.1-DRAFT defines a future architecture candidate. Current state is DESIGN_ONLY; every execution flag is false. Migration phases are candidates requiring separate Product Owner authorization.

| phaseId | description | entryCriteria | exitCriteria | rollbackTarget | authorizationRequired | currentlyAuthorized |
| --- | --- | --- | --- | --- | --- | --- |
| LEGACY_ONLY | Existing legacy runtime remains the only active write authority. | existing runtime unchanged | separate implementation authorization | LEGACY_ONLY | PRODUCT_OWNER_EXPLICIT | false |
| SHADOW_COMPARE | Compare synthetic candidates without reads or writes. | synthetic harness approved | compatibility blockers documented | LEGACY_ONLY | PRODUCT_OWNER_EXPLICIT | false |
| DUAL_WRITE_CANDIDATE | Future coordinated canonical and compatibility write design candidate. | all cutover entry criteria satisfied | trial evidence and reconciliation complete | LEGACY_ONLY | SEPARATE_WRITE_PATH_AUTHORIZATION | false |
| CANONICAL_PRIMARY_CANDIDATE | Future canonical source-of-truth candidate. | dual-write trial exit criteria satisfied | legacy retirement criteria satisfied | DUAL_WRITE_CANDIDATE | SEPARATE_CUTOVER_AUTHORIZATION | false |
| LEGACY_RETIREMENT_CANDIDATE | Final future legacy write-disable candidate. | legacy retirement criteria satisfied | explicit retirement approval | CANONICAL_PRIMARY_CANDIDATE | SEPARATE_RETIREMENT_AUTHORIZATION | false |
