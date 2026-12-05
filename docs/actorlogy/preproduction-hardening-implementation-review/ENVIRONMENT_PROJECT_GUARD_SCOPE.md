# Environment and Project Guard Scope

> REVIEW ONLY
> IMPLEMENTATION NOT AUTHORIZED
> PRODUCTION WRITE NOT AUTHORIZED
> PRODUCTION PILOT NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> APP CHECK CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

## Current

| field | value |
| --- | --- |
| environment | FUNCTIONS_EMULATOR or FIREBASE_EMULATOR_HUB plus FIRESTORE_EMULATOR_HOST |
| project | demo-* regex |
| result | EMULATOR_ONLY_ALLOWED or CANONICAL_WRITE_EMULATOR_ONLY |

## Future Candidate

| field | value |
| --- | --- |
| environment | closed explicit future configuration |
| project | exact future approved project configuration |
| productionProjectId | PRODUCT_OWNER_DECISION_REQUIRED |
| unknownEnvironment | DENY |
| missingProject | DENY |
| mismatch | DENY_AND_PRIVACY_SAFE_EVENT |


Candidate file: `functions/src/writePath/preproductionHardeningGate.ts`.
