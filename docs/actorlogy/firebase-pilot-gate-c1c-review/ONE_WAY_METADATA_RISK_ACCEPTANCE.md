# ONE WAY METADATA RISK ACCEPTANCE

Authority: HUMAN-APPROVAL-050. Parent frozen C1B: 1034aaaa05baf56dd0a9a9549bd66ccbe973d750.

ONE-WAY METADATA CONSTRAINT ACKNOWLEDGED

The [documented methods](https://firebase.google.com/docs/reference/appcheck/rest/v1/projects.apps.recaptchaEnterpriseConfig) are batchGet, get and patch. DELETE is absent. Exact restoration to absent/unconfigured metadata is NOT guaranteed.

This is review acknowledgement, NOT Product Owner execution risk acceptance. A future HAP must explicitly accept persistent registered metadata before authorizing the single PATCH. Empty-string/reset PATCH, API disablement or deletion of the referenced key must not be represented as exact rollback.

## Authority boundary

- APP CHECK CONFIG UPDATE AUTHORIZATION = FALSE
- APP CHECK ENFORCEMENT AUTHORIZATION = FALSE
- IAM CHANGE AUTHORIZATION = FALSE
- LOCAL PILOT SITE KEY INTEGRATION AUTHORIZATION = FALSE
- HOSTED E2E AUTHORIZATION = FALSE
- FUNCTIONS DEPLOYMENT AUTHORIZATION = FALSE
- HOSTING DEPLOYMENT AUTHORIZATION = FALSE
- PRODUCTION PILOT AUTHORIZATION = FALSE
