# Provider Selection Matrix

GATE-C0-ENTERPRISE-PROVIDER-REVIEW-001 / GATE-C0-0.1-DRAFT / HUMAN-APPROVAL-039

Status: **PASS**

Review date: 2026-09-04

> REVIEW ONLY. Runtime, tests, environment files, cloud resources, App Check registration/enforcement, IAM, deployment, and Pilot activation remain unauthorized.

| case | mode | siteKey | emulator | prod | expected |
| --- | --- | --- | --- | --- | --- |
| A | pilot | present | false | true | ReCaptchaEnterpriseProvider |
| B | non-pilot | present | false | any | ReCaptchaV3Provider |
| C | any | absent | any | any | NO_APP_CHECK_INITIALIZATION |
| D | any | any | true | false | NO_PRODUCTION_PROVIDER_INITIALIZATION |
| E | pilot | present | false | true | DEBUG_TOKEN_DISABLED |

All five cases are mandatory acceptance cases for the future implementation. Provider selection is configuration behavior only and cannot grant authentication, authorization, replay, write, read, or Pilot authority.
