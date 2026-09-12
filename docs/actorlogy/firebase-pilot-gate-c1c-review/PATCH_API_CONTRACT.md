# PATCH API CONTRACT

Authority: HUMAN-APPROVAL-050. Parent frozen C1B: 1034aaaa05baf56dd0a9a9549bd66ccbe973d750.

The [Firebase PATCH contract](https://firebase.google.com/docs/reference/appcheck/rest/v1/projects.apps.recaptchaEnterpriseConfig/patch) requires the resource name and updateMask; request and successful response are RecaptchaEnterpriseConfig. It explicitly illustrates siteKey as the mask. OAuth scope must be cloud-platform or firebase.

```json
{
  "method": "PATCH",
  "resourceName": "projects/157749312265/apps/1:157749312265:web:4a1035e9f5fb5dda9c31d8/recaptchaEnterpriseConfig",
  "updateMask": "siteKey",
  "requestType": "RecaptchaEnterpriseConfig",
  "responseType": "RecaptchaEnterpriseConfig"
}
```

[Resource methods](https://firebase.google.com/docs/reference/appcheck/rest/v1/projects.apps.recaptchaEnterpriseConfig) lists batchGet/get/patch, not DELETE. This review sends none of those mutating requests.

## Authority boundary

- APP CHECK CONFIG UPDATE AUTHORIZATION = FALSE
- APP CHECK ENFORCEMENT AUTHORIZATION = FALSE
- IAM CHANGE AUTHORIZATION = FALSE
- LOCAL PILOT SITE KEY INTEGRATION AUTHORIZATION = FALSE
- HOSTED E2E AUTHORIZATION = FALSE
- FUNCTIONS DEPLOYMENT AUTHORIZATION = FALSE
- HOSTING DEPLOYMENT AUTHORIZATION = FALSE
- PRODUCTION PILOT AUTHORIZATION = FALSE
