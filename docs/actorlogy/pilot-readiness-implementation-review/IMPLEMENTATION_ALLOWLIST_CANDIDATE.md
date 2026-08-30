# Implementation Allowlist Candidate

> Status: PILOT_READINESS_IMPLEMENTATION_AUTHORIZATION_REVIEW · APRIR-0.1-DRAFT · REVIEW ONLY
>
> PILOT READINESS IMPLEMENTATION AUTHORIZATION = NOT ACTIVE
> PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
> PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
> DEPLOYMENT AUTHORIZATION = NOT ACTIVE
> MIGRATION AUTHORIZATION = NOT ACTIVE
> CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE

This candidate is inactive and does not modify the Production `implementation_allowlist`.

## Allowed Existing Files

- src/firebase/config.ts
- src/api/apiClient.ts
- src/services/checkinSubmission.ts
- src/stores/useOfflineQueueStore.ts
- functions/src/middleware.ts
- functions/src/index.ts
- functions/src/writePath/types.ts
- functions/src/routes/admin.ts
- package.json
- package-lock.json
- functions/package.json
- functions/package-lock.json

## Allowed Existing Symbols

### src/firebase/config.ts

- firebase/app-check import
- getLimitedUseAppCheckToken [NEW]

### src/api/apiClient.ts

- ApiClientOptions [NEW]
- apiClient

### src/services/checkinSubmission.ts

- submitDailyCheck

### src/stores/useOfflineQueueStore.ts

- enqueue
- flushQueue

### functions/src/middleware.ts

- setupAppCheckMiddleware

### functions/src/index.ts

- middleware order
- pilotRetentionJob export [NEW]

### functions/src/writePath/types.ts

- AppCheckOutcome
- HardeningFailureCode

### functions/src/routes/admin.ts

- archiveProductionCandidate [NEW]

### package.json

- dependencies.react-router-dom

### functions/package.json

- overrides.fast-xml-parser [NEW]

## Allowed New Files

- functions/src/pilotReadiness/pilotGate.ts
- functions/src/pilotReadiness/securityEvent.ts
- functions/src/pilotReadiness/retentionPolicy.ts
- functions/src/pilotReadiness/retentionJob.ts
- playwright.pilot-hosted.config.ts
- tests/e2e/support/pilotSyntheticFixture.ts

## Allowed Test Files

- tests/e2e/pilot-app-check-hosted.spec.ts
- functions/src/pilotReadiness/__tests__/appCheckReplay.emulator.test.ts
- functions/src/pilotReadiness/__tests__/retention.emulator.test.ts
- functions/src/pilotReadiness/__tests__/securityAlerts.emulator.test.ts

## Candidate Package Changes

- react-router-dom/react-router patch to >=7.18.2 within approved 7.x
- fast-xml-parser exact override 5.10.1

## Active Dependency/Firebase/IAM Changes

- Dependency changes: None (not active)
- Firebase external changes: None (not active)
- IAM changes: None (not active)

## Prohibited

- firestore.rules
- storage.rules
- shared/measurement-registry/**
- shared/runtime-data-contract/**
- shared/questionnaire-definition/**
- shared/runtime-read-adapter/**
- shared/shadow-compatibility/**
- shared/write-migration-design/**
- shared/write-path-implementation-review/**
- shared/preproduction-hardening-review/**
- shared/preproduction-hardening-implementation-review/**
- shared/pilot-readiness-review/**
- src/routes/**
- src/components/**
- production project access
- development project reuse
- App Check enforcement before hosted pass
- IAM mutation without exact principal
- Rules change
- deployment
- migration
- backfill
- automatic destructive retention
