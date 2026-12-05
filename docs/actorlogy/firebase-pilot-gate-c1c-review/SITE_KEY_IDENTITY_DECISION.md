# SITE KEY IDENTITY DECISION

Authority: HUMAN-APPROVAL-050. Parent frozen C1B: 1034aaaa05baf56dd0a9a9549bd66ccbe973d750.

[Google reCAPTCHA terminology](https://docs.cloud.google.com/recaptcha/docs/reconcile-legacy-terminology) equates Key ID with site key. The [official GET sample](https://docs.cloud.google.com/recaptcha/docs/samples/recaptcha-enterprise-get-site-key) constructs projects/{project_id}/keys/{site_key}; the final segment is the identifier. [Firebase siteKey contract](https://firebase.google.com/docs/reference/appcheck/rest/v1/projects.apps.recaptchaEnterpriseConfig) requires the score-based site key, not siteSecret.

Decision: use LIVE_C1B_KEY_ID from the freshly fetched unique key resource, after full resource/spec validation. Never use the full resource name, a guessed suffix or a legacy secret.

```json
{
  "value": "Final path segment KEY_ID from immediately verified live key.name; not the full resource name, suffix, or secret.",
  "suffix": "f4ycFF",
  "keyIdHash": "3f1238a9086ccbabf696158b4cdf2a25c6ea043db520074291ec9faa27c64dd9",
  "resourceHash": "d2d037afb0453d7ee23d9ffa94cad5742365a69cf821bb2c8940e649659e1f28",
  "mustRefetchBeforeExecution": true
}
```

The read-back currently uses numeric project ID in its resource name. This is the exact C1B resource pin; do not rewrite its hash to a project-ID alias.

## Authority boundary

- APP CHECK CONFIG UPDATE AUTHORIZATION = FALSE
- APP CHECK ENFORCEMENT AUTHORIZATION = FALSE
- IAM CHANGE AUTHORIZATION = FALSE
- LOCAL PILOT SITE KEY INTEGRATION AUTHORIZATION = FALSE
- HOSTED E2E AUTHORIZATION = FALSE
- FUNCTIONS DEPLOYMENT AUTHORIZATION = FALSE
- HOSTING DEPLOYMENT AUTHORIZATION = FALSE
- PRODUCTION PILOT AUTHORIZATION = FALSE
