# Feature Gate Implementation Scope

> REVIEW ONLY
> IMPLEMENTATION NOT AUTHORIZED
> PRODUCTION WRITE NOT AUTHORIZED
> PRODUCTION PILOT NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> APP CHECK CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

## Exact Inventory

| filePath | symbol | default | configSource | parser | environmentSource | projectSource | clientControllable | failureBehavior |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| functions/src/writePath/featureGates.ts | enabled | false | process.env | exact string equality to true | caller environment object | GCLOUD_PROJECT then GOOGLE_CLOUD_PROJECT then FIREBASE_CONFIG.projectId | false | Unset or malformed enable value is false |
| functions/src/writePath/featureGates.ts | getCanonicalWriteFeatureGates | false | ACTOROLOGY_CANONICAL_WRITE_ENABLED | enabled | process.env by default | not evaluated here | false | dualWrite, canonicalRead, and productionCanonicalWrite remain literal false |
| functions/src/writePath/featureGates.ts | projectIdFrom | false | server environment | JSON.parse only for FIREBASE_CONFIG | GCLOUD_PROJECT / GOOGLE_CLOUD_PROJECT / FIREBASE_CONFIG | first available server value | false | Missing or malformed project identity becomes empty string |
| functions/src/writePath/featureGates.ts | assertEmulatorOnlyWriteEnvironment | false | feature gates plus emulator environment | exact booleans and demo-* regex | FUNCTIONS_EMULATOR or FIREBASE_EMULATOR_HUB plus FIRESTORE_EMULATOR_HOST | projectIdFrom | false | Throws CANONICAL_WRITE_EMULATOR_ONLY before store access |

## Candidate

| field | value |
| --- | --- |
| filePath | functions/src/writePath/preproductionHardeningGate.ts |
| symbols | resolveRuntimeEnvironment; resolveApprovedProject; evaluatePreproductionHardeningGate |
| requirements | server owned; default OFF; closed environment enum; exact future project configuration; unknown environment OFF; missing project OFF; malformed configuration OFF; App Check outcome required; client activation inputs ignored; Product Owner approval required before activation |
| productionProjectId | PRODUCT_OWNER_DECISION_REQUIRED |
