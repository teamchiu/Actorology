# Build and Regression Evidence

GATE-C0-ENTERPRISE-PROVIDER-IMPLEMENTATION-001 / GATE-C0-IMPL-0.1.0 / HUMAN-APPROVAL-040

Status: **PASS**

Implementation date: 2026-09-04

> LOCAL IMPLEMENTATION ONLY. Cloud App Check configuration, Enterprise key creation, IAM, Hosted E2E, deployment, Production Write and Production Pilot remain unauthorized.

## Commands

| command | result | evidence |
| --- | --- | --- |
| focused Gate C0 tests | PASS | 9/9 |
| App Check/replay/security regressions | PASS | 21/21 |
| npm test | PASS | 338 passed; 40 skipped |
| npm run lint | PASS | exit 0 |
| npm run build | PASS | tsc + Vite production |
| npm --prefix functions run build | PASS | Functions tsc |
| tsc -b | PASS | exit 0 |
| vite build --mode pilot | PASS | Pilot build |
| Pilot dist identity | PASS | Pilot project/app present; legacy absent; key absent |
| Gate C0 exact scope | PASS | approved files only |
| Manifest integrity | PASS | no duplicate/missing/hash mismatch |

## Pilot Artifact Identity

| field | value |
| --- | --- |
| pilotProjectIdPresent | true |
| approvedPilotAppIdPresent | true |
| teamChiuOsPresent | false |
| pilotSiteKeyInputEmpty | true |
| siteKeyEnvironmentNamePresentInDist | false |
| syntheticTestKeyPresentInDist | false |

The empty Pilot site key is expected before Gate C1. No Enterprise site-key literal or synthetic test key was embedded.
