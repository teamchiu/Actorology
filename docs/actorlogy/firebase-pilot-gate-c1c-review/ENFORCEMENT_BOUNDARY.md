# ENFORCEMENT BOUNDARY

Authority: HUMAN-APPROVAL-050. Parent frozen C1B: 1034aaaa05baf56dd0a9a9549bd66ccbe973d750.

Registration configures an attestation provider; it is not service enforcement. C1C permits no service/resource-policy PATCH. Baseline has zero service records and must remain OFF.

The [Firebase workflow](https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider) separates client setup/distribution, request metrics assessment and subsequent enforcement activation. None of those later actions is authorized by this review. No claim is made that successful registration alone provides live protection or replay enforcement.

## Authority boundary

- APP CHECK CONFIG UPDATE AUTHORIZATION = FALSE
- APP CHECK ENFORCEMENT AUTHORIZATION = FALSE
- IAM CHANGE AUTHORIZATION = FALSE
- LOCAL PILOT SITE KEY INTEGRATION AUTHORIZATION = FALSE
- HOSTED E2E AUTHORIZATION = FALSE
- FUNCTIONS DEPLOYMENT AUTHORIZATION = FALSE
- HOSTING DEPLOYMENT AUTHORIZATION = FALSE
- PRODUCTION PILOT AUTHORIZATION = FALSE
