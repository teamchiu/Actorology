# Firebase External Change Matrix

> Status: PILOT_READINESS_IMPLEMENTATION_AUTHORIZATION_REVIEW · APRIR-0.1-DRAFT · REVIEW ONLY
>
> PILOT READINESS IMPLEMENTATION AUTHORIZATION = NOT ACTIVE
> PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
> PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
> DEPLOYMENT AUTHORIZATION = NOT ACTIVE
> MIGRATION AUTHORIZATION = NOT ACTIVE
> CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE

| resourceType | exactPurpose | requiredValue | secretOrNonSecret | whoPerforms | reversible | validation | rollback | authorizationNeeded |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FIREBASE_PROJECT | dedicated one-project Pilot isolation | PRODUCT_OWNER_CONFIGURATION_REQUIRED | NON_SECRET_IDENTITY | PRODUCT_OWNER_OR_AUTHORIZED_CLOUD_ADMIN | false | project ID/number evidence and no reuse of development project | decommission runbook | FIREBASE_PROJECT_CREATION_AUTHORIZATION |
| WEB_APP_REGISTRATION | hosted Web/PWA config and App Check subject | PRODUCT_OWNER_CONFIGURATION_REQUIRED | NON_SECRET_CONFIG | AUTHORIZED_CLOUD_ADMIN | true | Web App ID matches token app_id and hosted build | remove registration after evidence/decommission | FIREBASE_EXTERNAL_CHANGE_AUTHORIZATION |
| HOSTING_TARGET | dedicated hosted synthetic E2E and Pilot origin | PRODUCT_OWNER_CONFIGURATION_REQUIRED | NON_SECRET_CONFIG | AUTHORIZED_RELEASE_OPERATOR | true | approved domains, CSP and rollback release | rollback Hosting release then disable site | DEPLOYMENT_AUTHORIZATION |
| AUTHENTICATION | authorized synthetic/Pilot identities only | approved provider and <=20 users | EXTERNAL_SECURITY_CONFIG | AUTHORIZED_CLOUD_ADMIN | true | provider/domain/user envelope review | disable provider and revoke users | FIREBASE_EXTERNAL_CHANGE_AUTHORIZATION |
| FIRESTORE | dedicated Pilot data store in asia-northeast3 | (default), asia-northeast3, existing Rules unchanged | EXTERNAL_SECURITY_CONFIG | AUTHORIZED_CLOUD_ADMIN | false | Rules hash and deny emulator suite | gate off; operator-reviewed disposition | FIREBASE_EXTERNAL_CHANGE_AUTHORIZATION |
| APP_CHECK_WEB_REGISTRATION | reCAPTCHA v3 attestation for hosted Web App | registered Web App plus v3 site key | SITE_KEY_NON_SECRET; PROVIDER_SECRET_EXTERNAL | AUTHORIZED_CLOUD_ADMIN | true | valid/missing/invalid hosted E2E | disable enforcement only under incident runbook; gate app first | APP_CHECK_EXTERNAL_CHANGE_AUTHORIZATION |
| IAM_ROLE | server token consumption | roles/firebaseappcheck.tokenVerifier on PRODUCT_OWNER_PROJECT_NUMBER-compute@developer.gserviceaccount.com | IAM_BINDING | AUTHORIZED_IAM_ADMIN | true | HOSTED-04/05 plus IAM-denied negative case | revoke role after Pilot gate off | IAM_CHANGE_AUTHORIZATION |
| FUNCTIONS_ENVIRONMENT | project/environment/App Check/Pilot/retention gates | explicit approved values; all write/destructive gates default false | MIXED_CONFIG_NO_VALUES_IN_REVIEW | AUTHORIZED_RELEASE_OPERATOR | true | fail-closed configuration matrix | set Pilot/retention/canonical gates false | DEPLOYMENT_AND_CONFIG_AUTHORIZATION |
| ALLOWED_DOMAIN | Auth and CORS hosted origin | PRODUCT_OWNER_CONFIGURATION_REQUIRED exact HTTPS origins | NON_SECRET_CONFIG | AUTHORIZED_CLOUD_ADMIN | true | allowed origin passes; unlisted origin denied | remove domain after gate off | FIREBASE_EXTERNAL_CHANGE_AUTHORIZATION |
| CLOUD_SCHEDULER | invoke disabled-by-default retention job | schedule/region/timezone PRODUCT_OWNER_CONFIGURATION_REQUIRED | EXTERNAL_OPERATIONAL_CONFIG | AUTHORIZED_CLOUD_ADMIN | true | dry-run only before destructive authorization | pause/delete schedule | RETENTION_DEPLOYMENT_AUTHORIZATION |
| CLOUD_MONITORING | eight security-critical alerts | one-event critical policies; traffic/latency monitor only | EXTERNAL_OPERATIONAL_CONFIG | AUTHORIZED_SECURITY_OPERATOR | true | eight synthetic alert tests and notification receipt | disable notification only after alternate escalation active | ALERT_EXTERNAL_CHANGE_AUTHORIZATION |

No listed change is active or authorized by Step 2K.
