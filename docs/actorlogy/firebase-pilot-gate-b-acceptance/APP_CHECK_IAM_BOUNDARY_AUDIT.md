# App Check and IAM Boundary Audit

GATE-B-ACCEPTANCE-001 / GATE-B-ACCEPTANCE-0.1-DRAFT / HUMAN-APPROVAL-037

Status: **GATE_B_PILOT_BASE_ENVIRONMENT_ACCEPTANCE_AUDIT_BLOCKED**

Audit date: 2026-09-03

> AUDIT ONLY / READ ONLY CLOUD. No cloud, IAM, App Check, Runtime, Rules, dependency, or deployment mutation is authorized.

## App Check

| field | value |
| --- | --- |
| API state | DISABLED |
| enforcementActive | false |
| providerRegistered | false |
| reCAPTCHA Enterprise key configured | false |
| classification | VERIFIED_INACTIVE_CONTROL_PLANE_API_DISABLED |

## IAM

| field | value |
| --- | --- |
| targetRole | roles/firebaseappcheck.tokenVerifier |
| custom target binding count | 0 |
| custom target member count | 0 |
| Firebase-managed service-account binding count | 3 |

Firebase-managed service-account bindings were counted separately. No member identity was persisted in audit evidence.
