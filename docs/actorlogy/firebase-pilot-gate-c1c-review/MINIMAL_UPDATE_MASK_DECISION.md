# MINIMAL UPDATE MASK DECISION

Authority: HUMAN-APPROVAL-050. Parent frozen C1B: 1034aaaa05baf56dd0a9a9549bd66ccbe973d750.

MINIMAL UPDATE MASK = siteKey

The [Firebase example](https://firebase.google.com/docs/reference/appcheck/rest/v1/projects.apps.recaptchaEnterpriseConfig/patch) supports this mask. The [normative FieldMask update rule](https://protobuf.dev/reference/protobuf/google.protobuf/#field-mask) requires values outside the mask to remain untouched. Therefore tokenTtl and riskAnalysis are omitted from both mask and body. Their live approved values remain 3600s and 0.5. [Firebase resource defaults](https://firebase.google.com/docs/reference/appcheck/rest/v1/projects.apps.recaptchaEnterpriseConfig) independently specifies one hour and score 0.5.

Do not widen the mask to siteKey,tokenTtl,riskAnalysis.minValidScore merely for explicitness. Post-GET verifies preservation; an unexpected value blocks without repair.

## Authority boundary

- APP CHECK CONFIG UPDATE AUTHORIZATION = FALSE
- APP CHECK ENFORCEMENT AUTHORIZATION = FALSE
- IAM CHANGE AUTHORIZATION = FALSE
- LOCAL PILOT SITE KEY INTEGRATION AUTHORIZATION = FALSE
- HOSTED E2E AUTHORIZATION = FALSE
- FUNCTIONS DEPLOYMENT AUTHORIZATION = FALSE
- HOSTING DEPLOYMENT AUTHORIZATION = FALSE
- PRODUCTION PILOT AUTHORIZATION = FALSE
