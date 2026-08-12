# Feature Gate Design

> REVIEW ONLY. IMPLEMENTATION NOT AUTHORIZED. PRODUCTION WRITE NOT AUTHORIZED. DEPLOYMENT NOT AUTHORIZED. MIGRATION NOT AUTHORIZED.

| name | default | serverBoundary | clientMutable |
| --- | --- | --- | --- |
| canonicalWriteEnabled | false | NEW_FILE_CANDIDATE functions/src/writePath/featureGates.ts | false |
| dualWriteEnabled | false | NEW_FILE_CANDIDATE functions/src/writePath/featureGates.ts | false |
| canonicalReadEnabled | false | NEW_FILE_CANDIDATE functions/src/writePath/featureGates.ts | false |
| productionCanonicalWriteEnabled | false | NEW_FILE_CANDIDATE functions/src/writePath/featureGates.ts | false |

Client payload values never control these gates. A future implementation must also hard-refuse any non-emulator project.
