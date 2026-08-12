# Implementation Allowlist Candidate

> REVIEW ONLY. IMPLEMENTATION NOT AUTHORIZED. PRODUCTION WRITE NOT AUTHORIZED. DEPLOYMENT NOT AUTHORIZED. MIGRATION NOT AUTHORIZED.

This is a candidate for a future Product Owner approval. It does not alter the production manifest allowlist.

## allowedFiles

- functions/src/routes/me.ts
- functions/package.json
- package.json

## allowedNewFiles

- functions/src/writePath/featureGates.ts
- functions/src/writePath/serverAuthorityGate.ts
- functions/src/writePath/canonicalValidator.ts
- functions/src/writePath/canonicalIdempotency.ts
- functions/src/writePath/canonicalWriteCoordinator.ts
- functions/src/writePath/auditEvent.ts
- functions/src/writePath/reconciliation.ts
- functions/src/writePath/types.ts

## allowedFunctions

- POST /me/daily-check gated extension
- server authority adapter
- ACRDC validator
- canonical five-element idempotency gate
- emulator-only write coordinator
- privacy-safe audit event builder
- operator-reviewed reconciliation classifier

## allowedTestFiles

- functions/src/writePath/__tests__/canonicalWrite.emulator.test.ts
- e2e/write-path/canonical-write-off.spec.ts

## allowedRulesFiles

- firestore.rules only under separate rulesChangeAuthorized approval

## prohibitedFiles

- shared/**
- src/routes/me/checkin.tsx
- src/services/checkinSubmission.ts
- src/api/apiClient.ts
- functions/src/index.ts
- storage.rules
- firebase.json
- .firebaserc
- src/firebase/**
- all generated functions/lib/**
- all existing tests

## runtimeFeatureDefault

| name | setting |
| --- | --- |
| canonicalWriteEnabled | false |
| dualWriteEnabled | false |
| canonicalReadEnabled | false |
| productionCanonicalWriteEnabled | false |


## firebaseEnvironment

AUTH/FIRESTORE/FUNCTIONS EMULATOR ONLY; demo-* project id; production project hard refusal

## dataPolicy

Synthetic-only; no real actor or production data; no migration/backfill; no raw answers or support note in telemetry; no production reads or writes.

## manifestImplementationAllowlistModified

false
