# reCAPTCHA Provider Confirmation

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
| currentProvider | ReCaptchaV3Provider |
| decision | KEEP_V3_FOR_INITIAL_PILOT_CANDIDATE |
| enterpriseMigrationNow | false |
| reclassifyWhen | UPGRADE_BEFORE_PILOT_REQUIRED if hosted E2E, enforcement evidence, provider quota/cost, abuse metrics or security review blocks v3 |

The current exact initialization is `src/firebase/config.ts::initializeAppCheck` with `ReCaptchaV3Provider`. Enterprise migration is not implicitly included.
