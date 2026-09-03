# Enterprise Provider Target Design

GATE-C0-ENTERPRISE-PROVIDER-REVIEW-001 / GATE-C0-0.1-DRAFT / HUMAN-APPROVAL-039

Status: **PASS**

Review date: 2026-09-04

> REVIEW ONLY. Runtime, tests, environment files, cloud resources, App Check registration/enforcement, IAM, deployment, and Pilot activation remain unauthorized.

## Frozen Future Design

| condition | provider | result |
| --- | --- | --- |
| MODE=pilot + site key + non-emulator | ReCaptchaEnterpriseProvider | INITIALIZE_APP_CHECK |
| MODE!=pilot + site key + non-emulator | ReCaptchaV3Provider | PRESERVE_CURRENT_BEHAVIOR |
| site key absent | none | NO_INITIALIZATION |
| emulator active | none | NO_PRODUCTION_PROVIDER_INITIALIZATION |

The future authorized change is limited to importing `ReCaptchaEnterpriseProvider` and selecting it inside the existing site-key/non-emulator initialization block when `import.meta.env.MODE === "pilot"`. All other Firebase initialization, token helpers, auto-refresh, debug restrictions, and API client behavior remain byte-for-byte or behaviorally unchanged as required by the later implementation authorization.

## Pseudocode

```ts
const provider = import.meta.env.MODE === 'pilot'
  ? new ReCaptchaEnterpriseProvider(appCheckSiteKey)
  : new ReCaptchaV3Provider(appCheckSiteKey);

appCheck = initializeAppCheck(app, {
  provider,
  isTokenAutoRefreshEnabled: true,
});
```

This pseudocode is a frozen design, not implemented code.
