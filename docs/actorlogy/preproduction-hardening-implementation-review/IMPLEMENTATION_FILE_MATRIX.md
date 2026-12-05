# Implementation File Matrix

> REVIEW ONLY
> IMPLEMENTATION NOT AUTHORIZED
> PRODUCTION WRITE NOT AUTHORIZED
> PRODUCTION PILOT NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> APP CHECK CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

| filePath | symbol | classification | changePurpose | securityImpact | requiresEmulator | requiresRulesTest | requiresBrowserE2E | rollbackImpact |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| functions/src/middleware.ts | shouldRequireAppCheck; setupAppCheckMiddleware | ALLOW_IMPLEMENTATION_CANDIDATE | Typed App Check outcome and explicit fail-closed Canonical candidate policy | HIGH | true | false | true | Gate OFF preserves Legacy |
| functions/src/routes/me.ts | runCanonicalAfterLegacySuccess | ALLOW_IMPLEMENTATION_CANDIDATE | Pass server-derived hardening evidence after Legacy success | HIGH | true | false | true | Ordering invariant must remain |
| functions/src/writePath/featureGates.ts | enabled; projectIdFrom; getCanonicalWriteFeatureGates; assertEmulatorOnlyWriteEnvironment | ALLOW_IMPLEMENTATION_CANDIDATE | Closed environment/project gate while preserving emulator-only behavior | HIGH | true | false | false | Default OFF |
| functions/src/writePath/auditEvent.ts | buildPrivacySafeWriteAuditEvent; emitPrivacySafeWriteAudit | ALLOW_IMPLEMENTATION_CANDIDATE | Add closed privacy-safe hardening outcomes | MEDIUM | true | false | false | Remove new metadata fields only |
| functions/src/writePath/types.ts | CanonicalFeatureGates; PrivacySafeCanonicalAuditEvent | ALLOW_IMPLEMENTATION_CANDIDATE | Type closed hardening states | MEDIUM | true | false | false | Coupled to gate/audit rollback |
| functions/src/writePath/preproductionHardeningGate.ts | new module | NEW_FILE_CANDIDATE | Fail-closed environment, project, App Check, and approval gate | HIGH | true | false | true | Delete module and call site; canonical stays emulator-only |
| functions/src/writePath/__tests__/preproductionHardening.emulator.test.ts | new test suite | NEW_FILE_CANDIDATE | Functions hardening regression coverage | HIGH | true | false | false | Test-only |
| tests/preproduction-hardening/firestore-canonical-deny.rules.test.ts | new test suite | NEW_FILE_CANDIDATE | Prove current default deny for Canonical client access | HIGH | true | true | false | Test-only |
| playwright.preprod.config.ts | new Playwright config | NEW_FILE_CANDIDATE | Local Web/PWA hardening E2E configuration | MEDIUM | true | false | true | Test-only |
| tests/e2e/preproduction-hardening.spec.ts | new Playwright suite | NEW_FILE_CANDIDATE | Ten browser hardening scenarios | HIGH | true | false | true | Test-only |
| package.json | future hardening test scripts and @firebase/rules-unit-testing | ALLOW_IMPLEMENTATION_CANDIDATE | Expose exact emulator/rules/E2E commands | LOW | true | true | true | Remove exact scripts/dependency |
| package-lock.json | dependency lock | ALLOW_IMPLEMENTATION_CANDIDATE | Lock Rules test dependency | LOW | false | true | false | Restore lock |
| functions/src/writePath/canonicalWriteCoordinator.ts | coordinateEmulatorCanonicalWrite | READ_ONLY_DEPENDENCY | Preserve Step 2F coordinator semantics | HIGH | true | false | false | None |
| functions/src/writePath/serverAuthorityGate.ts | buildVerifiedCanonicalAuthority | READ_ONLY_DEPENDENCY | Preserve server identity/membership/consent authority | HIGH | true | false | false | None |
| functions/src/writePath/canonicalValidator.ts | validateCanonicalSubmission | READ_ONLY_DEPENDENCY | Preserve strict contract validation | HIGH | true | false | false | None |
| functions/src/writePath/canonicalIdempotency.ts | resolveCanonicalIdempotency | READ_ONLY_DEPENDENCY | Preserve emulator idempotency semantics | HIGH | true | false | false | None |
| functions/src/writePath/reconciliation.ts | classifyCanonicalReconciliation | READ_ONLY_DEPENDENCY | Preserve non-destructive classification | HIGH | true | false | false | None |
| functions/src/index.ts | middleware order | READ_ONLY_DEPENDENCY | Preserve public/protected routing and middleware order | HIGH | true | false | true | None |
| src/firebase/config.ts | initializeAppCheck; getAppCheckToken | READ_ONLY_DEPENDENCY | Existing Web token source; server remains authoritative | MEDIUM | false | false | true | None |
| src/api/apiClient.ts | apiClient | READ_ONLY_DEPENDENCY | Existing header attachment; no client gate authority | MEDIUM | false | false | true | None |
| firestore.rules | match /{path=**} | READ_ONLY_DEPENDENCY | Default deny is tested, not changed | HIGH | true | true | false | None |
| storage.rules | entire file | PROHIBITED | No Storage scope | HIGH | false | false | false | Not applicable |
| firebase.json | entire file | PROHIBITED | Firebase configuration remains frozen | HIGH | false | false | false | Not applicable |
| .firebaserc | entire file | PROHIBITED | Production project identity remains unresolved and frozen | HIGH | false | false | false | Not applicable |
| src/routes/**; src/components/** | Actor and Staff UI | PROHIBITED | No UI or direct-read activation | HIGH | false | false | false | Not applicable |
