# App Check IAM Requirements

> Status: PILOT_READINESS_IMPLEMENTATION_AUTHORIZATION_REVIEW · APRIR-0.1-DRAFT · REVIEW ONLY
>
> PILOT READINESS IMPLEMENTATION AUTHORIZATION = NOT ACTIVE
> PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
> PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
> DEPLOYMENT AUTHORIZATION = NOT ACTIVE
> MIGRATION AUTHORIZATION = NOT ACTIVE
> CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE

| field | value |
| --- | --- |
| generation | GEN2 |
| evidence | functions/src/index.ts imports onRequest from firebase-functions/v2/https |
| region | asia-northeast3 |
| exportedFunction | api |
| explicitServiceAccountConfigured | false |
| serviceAccountModel | GEN2_DEFAULT_COMPUTE_SERVICE_ACCOUNT |
| effectiveServiceAccountTemplate | PRODUCT_OWNER_PROJECT_NUMBER-compute@developer.gserviceaccount.com |
| exactServiceAccountEmail | UNRESOLVED_UNTIL_PROJECT_NUMBER_CONFIGURATION |
| requiredReplayRole | roles/firebaseappcheck.tokenVerifier |
| requiredReplayPermission | firebaseappcheck.appCheckTokens.verify |
| iamChangeNow | false |

The current code is Gen2 and does not set an explicit service account. Therefore the candidate principal class is the Gen2 default Compute service account. The exact email cannot be instantiated before Product Owner supplies the dedicated project number. No IAM binding was changed.
