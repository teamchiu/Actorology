# Provider Implementation Evidence

GATE-C0-ENTERPRISE-PROVIDER-IMPLEMENTATION-001 / GATE-C0-IMPL-0.1.0 / HUMAN-APPROVAL-040

Status: **PASS**

Implementation date: 2026-09-04

> LOCAL IMPLEMENTATION ONLY. Cloud App Check configuration, Enterprise key creation, IAM, Hosted E2E, deployment, Production Write and Production Pilot remain unauthorized.

## Minimal Runtime Diff

| change | evidence |
| --- | --- |
| import | ReCaptchaEnterpriseProvider added beside existing ReCaptchaV3Provider |
| Pilot selection | MODE === pilot selects Enterprise |
| non-Pilot selection | all other modes retain v3 |
| existing guard | browser + site key + !useEmulator unchanged |
| auto refresh | isTokenAutoRefreshEnabled remains true |

## Source Hash

- Parent SHA-256: `d66de2d1b18bb38c29c70896cdc82f085308cc49e62f3e8dd3f2870c6864580d`
- Implemented SHA-256: `727a36df84a826bedf4e189d37c4f2dd15a6aee66294b3f834eee1300a5f3ba5`

No helper or test-only Runtime switch was added. Provider construction remains inside the existing browser + site-key + non-emulator condition.
