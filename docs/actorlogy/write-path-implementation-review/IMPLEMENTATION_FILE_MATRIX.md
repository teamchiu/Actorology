# Implementation File Matrix

> REVIEW ONLY. IMPLEMENTATION NOT AUTHORIZED. PRODUCTION WRITE NOT AUTHORIZED. DEPLOYMENT NOT AUTHORIZED. MIGRATION NOT AUTHORIZED.

| classification | filePath | symbol | changePurpose | changeType | riskLevel | requiresRulesChange | requiresEmulatorTest | requiresE2E | rollbackImpact |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ALLOW_IMPLEMENTATION_CANDIDATE | functions/src/routes/me.ts | POST /me/daily-check | Invoke a default-off coordinator after existing authority checks while preserving legacy contract. | MINIMAL_EXISTING_HANDLER_EXTENSION | HIGH | false | true | true | Remove gated call; legacy path remains. |
| NEW_FILE_CANDIDATE | functions/src/writePath/featureGates.ts | getCanonicalWriteFeatureGates | Server-owned default-false flags plus hard emulator/project guard. | SERVER_CONFIGURATION_BOUNDARY | HIGH | false | true | true | All false disables candidate. |
| NEW_FILE_CANDIDATE | functions/src/writePath/serverAuthorityGate.ts | buildVerifiedCanonicalAuthority | Derive actor/project/consent/version/timestamps from verified server context. | SERVER_AUTHORITY | HIGH | false | true | true | Candidate write refuses before legacy behavior changes. |
| NEW_FILE_CANDIDATE | functions/src/writePath/canonicalValidator.ts | validateCanonicalSubmission | Validate exact ACRDC and reject server-owned/outcome fields. | VALIDATION | HIGH | false | true | true | Candidate disabled; no record rewrite. |
| NEW_FILE_CANDIDATE | functions/src/writePath/canonicalIdempotency.ts | resolveCanonicalIdempotency | Scope key by actor, project, day, questionnaire version and idempotency key with payload digest. | IDEMPOTENCY | HIGH | false | true | true | Retain records; disable new candidate attempts. |
| NEW_FILE_CANDIDATE | functions/src/writePath/canonicalWriteCoordinator.ts | coordinateEmulatorCanonicalWrite | Coordinate validation, idempotency and emulator-only transaction without changing legacy authority. | COORDINATOR | CRITICAL | false | true | true | Disable gate; operator reviews candidate state. |
| NEW_FILE_CANDIDATE | functions/src/writePath/auditEvent.ts | buildPrivacySafeWriteAuditEvent | Emit codes and hashes only; exclude raw answers, support note and identity attributes. | AUDIT | HIGH | false | true | false | Disable candidate audit emission without deleting prior events. |
| NEW_FILE_CANDIDATE | functions/src/writePath/reconciliation.ts | classifyCanonicalReconciliation | Return operator-reviewed reconciliation state; no destructive correction. | RECONCILIATION | HIGH | false | true | false | Preserve evidence; manual review only. |
| NEW_FILE_CANDIDATE | functions/src/writePath/types.ts | CanonicalWriteCandidate types | Isolate candidate types from legacy DirectDailyAnswers. | TYPE_BOUNDARY | MEDIUM | false | false | false | Remove unused candidate types. |
| NEW_FILE_CANDIDATE | functions/src/writePath/__tests__/canonicalWrite.emulator.test.ts | emulator suite | Synthetic emulator security, idempotency and gate tests. | EMULATOR_TEST | LOW | false | true | false | Test-only. |
| NEW_FILE_CANDIDATE | e2e/write-path/canonical-write-off.spec.ts | browser E2E suite | Verify default-off and legacy preservation. | E2E_TEST | LOW | false | true | true | Test-only. |
| ALLOW_IMPLEMENTATION_CANDIDATE | firestore.rules | future canonical collection matches | Only if direct actor/TEAM CHIU candidate reads are separately authorized; deny production and cross-scope access. | RULES_CANDIDATE | CRITICAL | true | true | true | Restore default deny for candidate collections. |
| READ_ONLY_DEPENDENCY | shared/runtime-data-contract/canonical-runtime-data-contract.v0.1.schema.json | ACRDC-001 | Pinned validation contract. | READ_ONLY | LOW | false | false | false | None. |
| READ_ONLY_DEPENDENCY | shared/measurement-registry/master-registry.json | AMR-001 | Pinned question/field pairs. | READ_ONLY | LOW | false | false | false | None. |
| READ_ONLY_DEPENDENCY | shared/write-migration-design/write-migration-design.v0.1.json | AWMD-001 | Pinned migration and rollback policy. | READ_ONLY | LOW | false | false | false | None. |
| PROHIBITED | src/routes/me/checkin.tsx | CheckinPage / completeCheckin | Do not change Actor runtime in the first authorization candidate. | PROHIBITED_RUNTIME | CRITICAL | false | true | true | N/A. |
| PROHIBITED | src/services/checkinSubmission.ts | submitDailyCheck | Do not change the existing client public submission contract. | PROHIBITED_RUNTIME | CRITICAL | false | true | true | N/A. |
| PROHIBITED | functions/src/index.ts | api | No new public endpoint or Functions export for first implementation. | PROHIBITED_PUBLIC_BOUNDARY | CRITICAL | false | true | true | N/A. |
| PROHIBITED | shared/** | all frozen sources | Frozen sources cannot change under implementation authorization. | PROHIBITED_FROZEN_SOURCE | CRITICAL | false | false | false | N/A. |
| PROHIBITED | storage.rules | all | No Storage dependency is required for canonical write candidate. | PROHIBITED_RULES | HIGH | false | false | false | N/A. |
| PROHIBITED | firebase.json / .firebaserc / src/firebase/** | Firebase configuration | No Firebase environment or project changes. | PROHIBITED_CONFIG | CRITICAL | false | false | false | N/A. |
