# Implementation Allowlist Candidate

> REVIEW ONLY
> IMPLEMENTATION NOT AUTHORIZED
> PRODUCTION WRITE NOT AUTHORIZED
> PRODUCTION PILOT NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> APP CHECK CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

This is a candidate for a future Product Owner authorization. It does not modify the Production implementation allowlist.

## Allowed Existing Files

- functions/src/middleware.ts
- functions/src/routes/me.ts
- functions/src/writePath/featureGates.ts
- functions/src/writePath/auditEvent.ts
- functions/src/writePath/types.ts
- package.json
- package-lock.json

## Allowed Existing Symbols

### functions/src/middleware.ts

- shouldRequireAppCheck
- setupAppCheckMiddleware

### functions/src/routes/me.ts

- runCanonicalAfterLegacySuccess

### functions/src/writePath/featureGates.ts

- enabled
- projectIdFrom
- getCanonicalWriteFeatureGates
- assertEmulatorOnlyWriteEnvironment

### functions/src/writePath/auditEvent.ts

- buildPrivacySafeWriteAuditEvent
- emitPrivacySafeWriteAudit

### functions/src/writePath/types.ts

- CanonicalFeatureGates
- PrivacySafeCanonicalAuditEvent

### package.json

- future exact hardening test scripts
- @firebase/rules-unit-testing devDependency

### package-lock.json

- dependency lock changes caused only by the approved Rules test dependency

## Allowed New Files

- functions/src/writePath/preproductionHardeningGate.ts
- functions/src/writePath/__tests__/preproductionHardening.emulator.test.ts
- tests/preproduction-hardening/firestore-canonical-deny.rules.test.ts
- playwright.preprod.config.ts
- tests/e2e/preproduction-hardening.spec.ts

## Allowed Test Files

- functions/src/writePath/__tests__/preproductionHardening.emulator.test.ts
- tests/preproduction-hardening/firestore-canonical-deny.rules.test.ts
- playwright.preprod.config.ts
- tests/e2e/preproduction-hardening.spec.ts

## Prohibited Files

- firestore.rules
- storage.rules
- firebase.json
- .firebaserc
- functions/src/writePath/canonicalWriteCoordinator.ts
- functions/src/writePath/serverAuthorityGate.ts
- functions/src/writePath/canonicalValidator.ts
- functions/src/writePath/canonicalIdempotency.ts
- functions/src/writePath/reconciliation.ts
- functions/src/index.ts
- src/firebase/config.ts
- src/api/apiClient.ts
- src/routes/**
- src/components/**

## Policy

| field | value |
| --- | --- |
| rulesDecision | NO_RULES_CHANGE_REQUIRED_FOR_FIRST_HARDENING |
| defaultGateState | OFF |
| productionProjectPolicy | PRODUCT_OWNER_DECISION_REQUIRED_AND_EXACT_MATCH_FAIL_CLOSED |
| directReadPolicy | ALL_CANONICAL_CLIENT_DIRECT_READS_INACTIVE |
| productionDataPolicy | INDIVIDUAL_RAW_RESPONSE_READ_DENY |
| manifestImplementationAllowlistModified | false |
