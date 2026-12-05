# Provider Matrix Test Evidence

GATE-C0-ENTERPRISE-PROVIDER-IMPLEMENTATION-001 / GATE-C0-IMPL-0.1.0 / HUMAN-APPROVAL-040

Status: **PASS**

Implementation date: 2026-09-04

> LOCAL IMPLEMENTATION ONLY. Cloud App Check configuration, Enterprise key creation, IAM, Hosted E2E, deployment, Production Write and Production Pilot remain unauthorized.

| case | condition | expected | result | test |
| --- | --- | --- | --- | --- |
| A | Pilot + key + non-emulator | ReCaptchaEnterpriseProvider | PASS | C0-IMP-01 |
| B | non-Pilot + key + non-emulator | ReCaptchaV3Provider | PASS | C0-IMP-02 |
| C | site key absent | no initializeAppCheck | PASS | C0-IMP-03 |
| D | emulator | no production provider | PASS | C0-IMP-04 |
| E | Pilot production | debug token disabled | PASS | C0-IMP-05 |

The matrix is exercised with mocked Firebase constructors and no Cloud or network access. The full focused suite passed 9/9.
