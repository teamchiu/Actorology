# Functions and Hosting Audit

GATE-B-ACCEPTANCE-001 / GATE-B-ACCEPTANCE-0.1-DRAFT / HUMAN-APPROVAL-037

Status: **GATE_B_PILOT_BASE_ENVIRONMENT_ACCEPTANCE_AUDIT_BLOCKED**

Audit date: 2026-09-03

> AUDIT ONLY / READ ONLY CLOUD. No cloud, IAM, App Check, Runtime, Rules, dependency, or deployment mutation is authorized.

## Functions

| field | value |
| --- | --- |
| deployedCount | 0 |
| classification | VERIFIED_ZERO_CONTROL_PLANE_APIS_DISABLED |
| Cloud Functions API | DISABLED |
| Cloud Run API | DISABLED |

A deployed Gen1/Gen2 function or Cloud Run service cannot exist while its required control-plane API is disabled.

## Hosting

| field | value |
| --- | --- |
| siteResourceExists | true |
| siteId | actorlogy-pilot-kr-01 |
| liveChannelExists | true |
| liveReleaseName |  |
| productionReleaseCount | 0 |
| versionCount | 0 |
| Gate B intentional deployments | 0 |

The Firebase-managed site resource and live channel exist, but there is no Hosting version or production release. Site existence is not treated as deployment.
