# Debug Token Invariant Evidence

GATE-C0-ENTERPRISE-PROVIDER-IMPLEMENTATION-001 / GATE-C0-IMPL-0.1.0 / HUMAN-APPROVAL-040

Status: **PASS**

Implementation date: 2026-09-04

> LOCAL IMPLEMENTATION ONLY. Cloud App Check configuration, Enterprise key creation, IAM, Hosted E2E, deployment, Production Write and Production Pilot remain unauthorized.

| field | value |
| --- | --- |
| Runtime condition | appCheckDebugToken && !import.meta.env.PROD |
| Pilot production result | DISABLED |
| Test | C0-IMP-05 PASS |
| Production bypass added | false |

The existing non-PROD restriction was not edited or weakened.
