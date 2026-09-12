# PATCH REQUEST SPEC

Authority: HUMAN-APPROVAL-050. Parent frozen C1B: 1034aaaa05baf56dd0a9a9549bd66ccbe973d750.

REVIEW ONLY — DO NOT SEND.

Logical candidate:

`PATCH https://firebaseappcheck.googleapis.com/v1/projects/157749312265/apps/1:157749312265:web:4a1035e9f5fb5dda9c31d8/recaptchaEnterpriseConfig?updateMask=siteKey`

Frozen wire URL:

`PATCH https://firebaseappcheck.googleapis.com/v1/projects/157749312265/apps/1%3A157749312265%3Aweb%3A4a1035e9f5fb5dda9c31d8/recaptchaEnterpriseConfig?updateMask=siteKey`

Body (exactly two fields):

```json
{
  "name": "projects/157749312265/apps/1:157749312265:web:4a1035e9f5fb5dda9c31d8/recaptchaEnterpriseConfig",
  "siteKey": "LIVE_C1B_KEY_ID"
}
```

The [Google HttpRule encoding rule](https://docs.cloud.google.com/endpoints/docs/grpc-service-config/reference/rpc/google.api#google.api.HttpRule) percent-encodes colons during variable expansion while preserving resource path separators. Encode each segment once, not the entire slash-separated resource. Keep the JSON name unescaped. The logical and encoded GET paths returned identical config hashes in this review. PATCH equivalence was not executed; wire encoding follows the documented rule. The name identifies the same target; it is not an additional update-mask field. No complete site-key value is committed.

## Authority boundary

- APP CHECK CONFIG UPDATE AUTHORIZATION = FALSE
- APP CHECK ENFORCEMENT AUTHORIZATION = FALSE
- IAM CHANGE AUTHORIZATION = FALSE
- LOCAL PILOT SITE KEY INTEGRATION AUTHORIZATION = FALSE
- HOSTED E2E AUTHORIZATION = FALSE
- FUNCTIONS DEPLOYMENT AUTHORIZATION = FALSE
- HOSTING DEPLOYMENT AUTHORIZATION = FALSE
- PRODUCTION PILOT AUTHORIZATION = FALSE
