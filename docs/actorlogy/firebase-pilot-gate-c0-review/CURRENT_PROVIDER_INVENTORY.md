# Current App Check Provider Inventory

GATE-C0-ENTERPRISE-PROVIDER-REVIEW-001 / GATE-C0-0.1-DRAFT / HUMAN-APPROVAL-039

Status: **PASS**

Review date: 2026-09-04

> REVIEW ONLY. Runtime, tests, environment files, cloud resources, App Check registration/enforcement, IAM, deployment, and Pilot activation remain unauthorized.

## Actual Source Inventory

| surface | actual | evidence |
| --- | --- | --- |
| provider import | ReCaptchaV3Provider | src/firebase/config.ts:3-7 |
| initialization | initializeAppCheck only when browser + site key + non-emulator | src/firebase/config.ts:70-75 |
| provider construction | new ReCaptchaV3Provider(appCheckSiteKey) | src/firebase/config.ts:72 |
| token refresh | isTokenAutoRefreshEnabled: true | src/firebase/config.ts:73 |
| standard token | getToken(appCheck, false) | src/firebase/config.ts:77-85 |
| limited-use token | getLimitedUseToken(appCheck) | src/firebase/config.ts:88-96 |
| debug token | non-production only | src/firebase/config.ts:64-68 |
| emulator | provider initialization skipped | src/firebase/config.ts:37,70 |
| API header | caller header stripped then SDK token injected as X-Firebase-AppCheck | src/api/apiClient.ts:43-47,72-80 |
| local replay candidate | test MODE + emulator + explicit local flag only | src/api/apiClient.ts:68-75 |

## Current Decision

The installed Runtime currently selects `ReCaptchaV3Provider` for every browser, non-emulator configuration with a non-empty site key. This is an accepted current-state observation, not a C0 failure. `MODE === "pilot"` has no provider-selection effect today.

The debug token is only assigned when `!import.meta.env.PROD`; a Vite Pilot production build therefore cannot enable it through the current path. Emulator mode skips production App Check provider initialization.
