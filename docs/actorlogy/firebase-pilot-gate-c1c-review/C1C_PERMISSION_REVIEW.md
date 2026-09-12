# C1C PERMISSION REVIEW

Authority: HUMAN-APPROVAL-050. Parent frozen C1B: 1034aaaa05baf56dd0a9a9549bd66ccbe973d750.

Exact permission: firebaseappcheck.recaptchaEnterpriseConfig.update. The [official IAM permission index](https://docs.cloud.google.com/iam/docs/roles-permissions/firebaseappcheck) includes roles/owner. HAP-043 recorded prior capability; C1B recorded unconditional Owner and stable policy. This review independently re-read the current policy and testIamPermissions.

```json
{
  "owner": true,
  "policyHash": "bbf673e5e8f8604f05e436a5e6ee210e83c874ed193736c9e93047f28e25bf1d",
  "currentPermissions": [
    "firebaseappcheck.recaptchaEnterpriseConfig.get",
    "firebaseappcheck.recaptchaEnterpriseConfig.update",
    "firebaseappcheck.services.get",
    "recaptchaenterprise.keys.get",
    "recaptchaenterprise.keys.list"
  ]
}
```

Sufficient for permission review, not authority or a guarantee against future policy changes. Recheck at execution. roles/firebaseappcheck.tokenVerifier is a separate token-consumption capability and later Gate; do not grant it here. No IAM mutation.

## Authority boundary

- APP CHECK CONFIG UPDATE AUTHORIZATION = FALSE
- APP CHECK ENFORCEMENT AUTHORIZATION = FALSE
- IAM CHANGE AUTHORIZATION = FALSE
- LOCAL PILOT SITE KEY INTEGRATION AUTHORIZATION = FALSE
- HOSTED E2E AUTHORIZATION = FALSE
- FUNCTIONS DEPLOYMENT AUTHORIZATION = FALSE
- HOSTING DEPLOYMENT AUTHORIZATION = FALSE
- PRODUCTION PILOT AUTHORIZATION = FALSE
