# Pilot Readiness Implementation Preconditions

> Status: PILOT_READINESS_IMPLEMENTATION_AUTHORIZATION_REVIEW · APRIR-0.1-DRAFT · REVIEW ONLY
>
> PILOT READINESS IMPLEMENTATION AUTHORIZATION = NOT ACTIVE
> PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
> PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
> DEPLOYMENT AUTHORIZATION = NOT ACTIVE
> MIGRATION AUTHORIZATION = NOT ACTIVE
> CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE

## Required Tests

- Step 2K deterministic source validation and report drift
- App Check unit cases: missing, invalid, valid standard, valid limited-use, already consumed, IAM/service failure
- offline retry: token never persisted, fresh token per attempt, immutable payload/key, bounded retry
- canonical idempotency: same key/same payload and same key/mutated payload
- Hosted Playwright HOSTED-01..06
- retention emulator RETENTION-01..06 including +90-day boundary and exclusions
- security alert emulator ALERT-01..08 with redaction and gate-off
- dependency read-only audit and install-graph confirmation
- npm test
- npm run lint
- npm run build
- npm --prefix functions run build
- Step 2F and Step 2I emulator regressions after any future implementation

## Remaining P0/P1

| priority | item | owner | status |
| --- | --- | --- | --- |
| P0 | Dedicated Pilot project ID, project number, Web App ID and domains are unresolved | PRODUCT_OWNER | BLOCKS_IMPLEMENTATION_ACTIVATION |
| P0 | Exact IAM principal cannot be materialized until project number exists; no role binding is authorized | PRODUCT_OWNER_AUTHORIZED_IAM_ADMIN | BLOCKS_REPLAY_HOSTED_PASS |
| P0 | Hosted App Check six-case suite has not run | AUTHORIZED_TEST_OPERATOR | BLOCKS_PILOT |
| P0 | Project endedAt authoritative write source and DELETE versus DEIDENTIFY record-class decision remain unimplemented | PRODUCT_OWNER_PRIVACY_OWNER | BLOCKS_RETENTION_ACTIVATION |
| P0 | Eight critical alerts and gate-off path are not implemented or externally configured | SECURITY_OPERATOR | BLOCKS_PILOT |
| P1 | Two non-reachable High advisories remain installed pending scoped remediation authorization | DEPENDENCY_MAINTAINER_SECURITY_REVIEWER | BLOCKS_DEPENDENCY_ACCEPTANCE |
| P1 | Active Web Legacy DailyCheckSubmission has no business idempotency key; hosted same-key semantics need authorized canonical synthetic request or Legacy extension decision | PRODUCT_OWNER_ARCHITECT | BLOCKS_HOSTED_06_EXACT_EXECUTION |

## External Authorization Boundary

Every external change requires a later approval naming the exact project, principal, value, operator, validation and rollback. Review PASS is not implementation or Pilot activation.
