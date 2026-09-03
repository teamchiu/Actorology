# Enterprise Readiness Evidence

GATE-B-ACCEPTANCE-001 / GATE-B-ACCEPTANCE-0.1-DRAFT / HUMAN-APPROVAL-037

Status: **GATE_B_PILOT_BASE_ENVIRONMENT_ACCEPTANCE_AUDIT_BLOCKED**

Audit date: 2026-09-03

> AUDIT ONLY / READ ONLY CLOUD. No cloud, IAM, App Check, Runtime, Rules, dependency, or deployment mutation is authorized.

| field | value |
| --- | --- |
| firebaseCliVersion | 15.24.0 |
| firebaseSdkVersion | 12.11.0 |
| reCaptchaEnterpriseProviderAvailable | true |
| getLimitedUseTokenAvailable | true |
| officialDocumentationCheckedOn | 2026-09-03 |
| recaptchaEnterpriseRecommendedForNewWebIntegrations | true |
| providerSupported | true |
| limitedUseTokenSupportedForCustomBackendReplayProtection | true |

Official Firebase documentation checked on 2026-09-03 states that reCAPTCHA Enterprise is recommended for new Web integrations, supports `ReCaptchaEnterpriseProvider`, and retains `getLimitedUseToken` for non-Firebase backends protected by replay protection. No provider code or cloud provider configuration was changed.
