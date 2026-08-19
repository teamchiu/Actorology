# Environment and Project Guard

> DESIGN REVIEW ONLY
> PRODUCTION WRITE NOT AUTHORIZED
> PILOT NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> APP CHECK CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

Status: **DESIGN REVIEW ONLY**. No implementation or execution authority is granted.

| environment | allowedProjectClass | canonicalWriteCandidateAllowed | readCandidateAllowed | appCheckRequirement | rulesRequirement | dataPolicy |
| --- | --- | --- | --- | --- | --- | --- |
| EMULATOR | demo-* only | EXPLICIT_LOCAL_FLAG_ONLY | false | EXPLICIT_LOCAL_BYPASS_PERMITTED | EMULATOR_TEST_BOUNDARY | SYNTHETIC_ONLY |
| STAGING_OR_PILOT | EXACT_ALLOWLIST_PRODUCT_OWNER_DECISION_REQUIRED | false | false | REQUIRED | IMPLEMENTED_REVIEWED_AND_EMULATOR_TESTED | PILOT_DATA_ONLY_AFTER_SEPARATE_AUTHORIZATION |
| PRODUCTION | EXACT_ALLOWLIST_PRODUCT_OWNER_DECISION_REQUIRED | false | false | REQUIRED | IMPLEMENTED_REVIEWED_AND_EMULATOR_TESTED | NO_ACCESS_OR_WRITE_AUTHORIZED |

## Collection boundary

| setting | decision |
| --- | --- |
| emulatorCollections | ["__emulator_canonical_daily_checks","__emulator_canonical_idempotency"] |
| productionPlaceholder | CANONICAL_PRODUCTION_PATH_PRODUCT_OWNER_DECISION_REQUIRED |
| sameNamePermitted | false |
| collectionCreationAuthorized | false |
| reason | Prevent emulator artifacts, rules assumptions and operational tooling from being mistaken for a production store |
