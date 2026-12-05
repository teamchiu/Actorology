# Security Alert Implementation Scope

> Status: PILOT_READINESS_IMPLEMENTATION_AUTHORIZATION_REVIEW · APRIR-0.1-DRAFT · REVIEW ONLY
>
> PILOT READINESS IMPLEMENTATION AUTHORIZATION = NOT ACTIVE
> PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
> PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
> DEPLOYMENT AUTHORIZATION = NOT ACTIVE
> MIGRATION AUTHORIZATION = NOT ACTIVE
> CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE

## Event Contract

- Threshold: ONE_EVENT_IMMEDIATE_ESCALATION
- Traffic/latency: MONITOR_ONLY_UNTIL_BASELINE
- Emitter: `functions/src/pilotReadiness/securityEvent.ts::emitSecurityCriticalEvent`
- Gate off: `functions/src/pilotReadiness/pilotGate.ts::evaluatePilotOperationalGate using ACTOROLOGY_PILOT_DAILY_CHECK_ENABLED default false`
- Owner: SYSTEM_OPERATOR; escalation: TEAM_CHIU_LEAD → PRODUCT_OWNER

Allowed fields:

- schemaVersion
- eventType
- severity
- requestId
- route
- projectRefHash
- principalClass
- control
- outcome
- occurredAt

Prohibited fields:

- uid
- email
- raw token
- raw request body
- questionnaire response
- comment
- body data

## Eight Critical Events

| event | detectionSource | loggingSource | gateAction | test |
| --- | --- | --- | --- | --- |
| PRIVACY_BOUNDARY_VIOLATION | privacy-safe serializer rejects prohibited field or synthetic privacy canary appears | emitSecurityCriticalEvent | disable Pilot Daily Check gate | ALERT-01 inject prohibited synthetic metadata and assert redaction+alert |
| UNAUTHORIZED_READ_ACCEPTED | synthetic negative read probe unexpectedly returns 2xx/data | hosted E2E security result ingester | disable affected read surface and Pilot gate | ALERT-02 cross-user/cross-project synthetic read must deny |
| UNAUTHORIZED_WRITE_ACCEPTED | synthetic negative write probe observes persisted unauthorized record | hosted E2E security result ingester | disable affected write surface and Pilot gate | ALERT-03 wrong-project/role write must deny and persist zero |
| PRODUCTION_ENVIRONMENT_ESCAPE | resolveRuntimeEnvironment/assertEmulatorOnlyWriteEnvironment detects forbidden environment/project | security event emitter from feature gate failure | canonical and Pilot gates OFF | ALERT-04 production candidate with unresolved project fails closed |
| PROJECT_ISOLATION_BYPASS | verified requester project differs from requested/persisted project or synthetic cross-project probe succeeds | authority gate/security test result | Pilot gate OFF and membership review | ALERT-05 wrong-project actor and staff scenarios |
| AUTHORITY_BYPASS | serverAuthorityGate or role/approval/consent check unexpectedly allows incomplete authority | authority failure security event | write gate OFF | ALERT-06 missing role/status/consent evidence |
| APP_CHECK_BYPASS | missing/invalid/consumed token reaches handler or creates a write | App Check middleware plus hosted postcondition probe | Pilot gate OFF | ALERT-07 missing/invalid/replay cases persist zero |
| CANONICAL_LEGACY_UNEXPLAINED_DATA_LOSS | classifyCanonicalReconciliation returns unexplained mismatch/data-loss state | writePath audit event bridged to critical event emitter | canonical gate OFF; preserve Legacy authority; operator reconciliation | ALERT-08 synthetic reconciliation mismatch |

## External Configuration

- Cloud Logging closed-metadata log filter
- one-event log-based metric per critical class or approved aggregate
- Cloud Monitoring alert policy
- notification channel
- runbook link and owner rotation
