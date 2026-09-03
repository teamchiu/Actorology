# App Check Security Boundary

GATE-C0-ENTERPRISE-PROVIDER-REVIEW-001 / GATE-C0-0.1-DRAFT / HUMAN-APPROVAL-039

Status: **PASS**

Review date: 2026-09-04

> REVIEW ONLY. Runtime, tests, environment files, cloud resources, App Check registration/enforcement, IAM, deployment, and Pilot activation remain unauthorized.

## Authorization State

| authority | value |
| --- | --- |
| runtimeImplementationAuthorization | false |
| appCheckExternalChangeAuthorization | false |
| recaptchaEnterpriseKeyCreationAuthorization | false |
| iamChangeAuthorization | false |
| hostedE2EAuthorization | false |
| functionsDeploymentAuthorization | false |
| hostingDeploymentAuthorization | false |
| productionWriteAuthorization | false |
| productionPilotAuthorization | false |

## Trust Boundary

- MODE is not authentication or authorization.
- Client provider selection is not a trusted security boundary.
- Firebase App Check backend verification remains mandatory before protected work.
- Replay protection remains backend-controlled and default OFF outside the local test envelope.
- App Check enforcement remains OFF until separately approved.
- Canonical write and direct canonical read authority remain unchanged.
- Production Pilot authority remains false.

## Replay Protection Invariants

| invariant | actualEvidence | mustRemain |
| --- | --- | --- |
| standard token helper | getAppCheckToken -> getToken(appCheck,false) | UNCHANGED |
| limited-use token helper | getLimitedUseAppCheckToken -> getLimitedUseToken(appCheck) | UNCHANGED |
| client gate | test MODE + emulator + explicit local flag | UNCHANGED |
| header | X-Firebase-AppCheck injected from SDK result | UNCHANGED |
| backend consumption | verifyToken(appCheckToken,{consume:true}) | UNCHANGED |
| consumed rejection | alreadyConsumed => 401 APP_CHECK_REPLAY_REJECT | UNCHANGED |
| IAM failure | 503 APP_CHECK_CONSUMPTION_PERMISSION_DENIED | UNCHANGED |
| service failure | 503 APP_CHECK_SERVICE_UNAVAILABLE | UNCHANGED |
| offline token persistence | OFFLINE_QUEUE_TOKEN_PERSISTENCE_BLOCKED | UNCHANGED |
| hosted execution | NOT_RUN_EXTERNAL_AUTHORIZATION_REQUIRED | UNCHANGED |

Client `MODE` and provider selection are attacker-observable build inputs. The backend/Firebase verification decision is the security boundary. Replay consumption and business idempotency remain separate controls.
