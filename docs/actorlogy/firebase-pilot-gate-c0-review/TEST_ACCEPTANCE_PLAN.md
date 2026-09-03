# Gate C0 Test Acceptance Plan

GATE-C0-ENTERPRISE-PROVIDER-REVIEW-001 / GATE-C0-0.1-DRAFT / HUMAN-APPROVAL-039

Status: **PASS**

Review date: 2026-09-04

> REVIEW ONLY. Runtime, tests, environment files, cloud resources, App Check registration/enforcement, IAM, deployment, and Pilot activation remain unauthorized.

## Future Implementation Tests

| id | scope | assertion |
| --- | --- | --- |
| C0-IMPL-01 | pilot provider | pilot + key + non-emulator constructs Enterprise exactly once |
| C0-IMPL-02 | non-pilot provider | non-pilot + key + non-emulator preserves v3 |
| C0-IMPL-03 | missing key | no provider and no initializeAppCheck |
| C0-IMPL-04 | emulator | no production provider initialization |
| C0-IMPL-05 | Pilot debug | production Pilot cannot set debug token |
| C0-IMPL-06 | tokens | standard and limited-use helper semantics unchanged |
| C0-IMPL-07 | API client | header stripping/injection and acquisition failure unchanged |
| C0-IMPL-08 | replay backend | consume/reject/IAM/service classifications unchanged |
| C0-IMPL-09 | offline queue | token persistence remains zero |
| C0-IMPL-10 | frozen surfaces | no Rules/Functions/dependency/env/cloud change |

## C0 Validation Commands

| command | result |
| --- | --- |
| npm test | PASS |
| npm run lint | PASS |
| npm run build | PASS |
| npm --prefix functions run build | PASS |
| tsc -b | PASS |
| vite build --mode pilot | PASS |
| Pilot dist identity scan | PASS |
| Gate C0 exact scope | PASS |
| Gate C0 manifest integrity | PASS |
| Unrelated dirty file hash preservation | PASS |

No existing test file was modified in C0. Future tests must mock provider constructors and initialization; hosted network tests remain separately authorized and are not part of C0.
