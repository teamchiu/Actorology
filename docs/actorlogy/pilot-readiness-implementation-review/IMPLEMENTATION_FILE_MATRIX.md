# Implementation File Matrix

> Status: PILOT_READINESS_IMPLEMENTATION_AUTHORIZATION_REVIEW · APRIR-0.1-DRAFT · REVIEW ONLY
>
> PILOT READINESS IMPLEMENTATION AUTHORIZATION = NOT ACTIVE
> PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
> PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
> DEPLOYMENT AUTHORIZATION = NOT ACTIVE
> MIGRATION AUTHORIZATION = NOT ACTIVE
> CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE

| filePath | symbol | gapId | classification | changePurpose | securityImpact | firebaseExternalChange | iamChange | requiresHostedE2E | requiresEmulator | requiresBrowserE2E | rollbackImpact |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| src/firebase/config.ts | getLimitedUseAppCheckToken [NEW] | PILOT-GAP-003 | ALLOW_IMPLEMENTATION_CANDIDATE | acquire limited-use token per Daily Check network attempt | replay-resistant client token | true | false | true | false | true | revert Daily Check token mode to blocked; do not silently fall back to standard token |
| src/api/apiClient.ts | apiClient; ApiClientOptions [NEW] | PILOT-GAP-003 | ALLOW_IMPLEMENTATION_CANDIDATE | select standard versus limited-use token without widening endpoint scope | prevents accidental standard-token use | false | false | true | false | true | Daily Check gate OFF |
| src/services/checkinSubmission.ts | submitDailyCheck | PILOT-GAP-003 | ALLOW_IMPLEMENTATION_CANDIDATE | request limited-use token mode for POST daily-check | endpoint-specific replay contract | false | false | true | true | true | queue remains; no standard-token fallback |
| src/stores/useOfflineQueueStore.ts | enqueue; flushQueue | PILOT-GAP-003 | ALLOW_IMPLEMENTATION_CANDIDATE | preserve immutable logical payload/key and acquire fresh token on each flush | prevents token persistence and mutated retry | false | false | true | true | true | retain encrypted item for operator-safe retry |
| src/utils/encryptedQueueStorage.ts | persistEncryptedQueueItem; loadEncryptedQueue | PILOT-GAP-003 | READ_ONLY_DEPENDENCY | evidence that tokens are not stored and payload identity is stable | offline confidentiality | false | false | false | false | true | no candidate change |
| functions/src/middleware.ts | setupAppCheckMiddleware | PILOT-GAP-003 | ALLOW_IMPLEMENTATION_CANDIDATE | consume limited-use token only for POST /me/daily-check and reject alreadyConsumed | server replay protection and fail-closed errors | true | true | true | true | true | Pilot Daily Check gate OFF before removing consume |
| functions/src/writePath/types.ts | AppCheckOutcome; HardeningFailureCode | PILOT-GAP-003 | ALLOW_IMPLEMENTATION_CANDIDATE | closed outcome enums for replay/IAM/service errors | privacy-safe observability | false | false | true | true | false | schema-compatible enum rollback review |
| functions/src/index.ts | api middleware order; pilotRetentionJob [NEW] | PILOT-GAP-003,PILOT-GAP-004 | ALLOW_IMPLEMENTATION_CANDIDATE | preserve middleware order and export separately gated scheduled job | verification precedes auth/write; retention isolated | true | true | true | true | false | disable gates and scheduler |
| functions/src/routes/me.ts | POST /me/daily-check; runCanonicalAfterLegacySuccess | PILOT-GAP-003 | READ_ONLY_DEPENDENCY | prove Legacy commit ordering and canonical idempotency interaction | CANDIDATE_ONLY remains impossible | false | false | true | true | true | no candidate change unless future Legacy idempotency extension separately approved |
| functions/src/writePath/canonicalIdempotency.ts | canonicalScope; resolveCanonicalIdempotency | PILOT-GAP-003 | READ_ONLY_DEPENDENCY | existing same/mutated logical submission semantics | payload hash conflict detection | false | false | true | true | false | frozen no change |
| functions/src/pilotReadiness/pilotGate.ts | evaluatePilotOperationalGate [NEW] | PILOT-GAP-005 | NEW_FILE_CANDIDATE | default-off operator gate for Pilot Daily Check | one-step stop mechanism | true | false | true | true | false | set gate false |
| functions/src/pilotReadiness/securityEvent.ts | emitSecurityCriticalEvent [NEW] | PILOT-GAP-005 | NEW_FILE_CANDIDATE | closed-metadata eight-event emission | escalation without PII | true | false | true | true | false | gate stays off if alert transport fails |
| functions/src/pilotReadiness/retentionPolicy.ts | computeRetentionDeadline; classifyRetentionRecord [NEW] | PILOT-GAP-004 | NEW_FILE_CANDIDATE | +90-day and exclusion policy pure functions | prevents premature/exempt deletion | false | false | false | true | false | no data action in pure policy |
| functions/src/pilotReadiness/retentionJob.ts | pilotRetentionJob [NEW] | PILOT-GAP-004 | NEW_FILE_CANDIDATE | operator-reviewed dry-run/execute scheduled workflow | auditable retention enforcement | true | true | false | true | false | disable schedule/gate; never restore deleted data without separate backup authority |
| functions/src/routes/admin.ts | archiveProductionCandidate [NEW ROUTE/SYMBOL] | PILOT-GAP-004 | ALLOW_IMPLEMENTATION_CANDIDATE | server-owned endedAt source with recent-auth audit | authoritative retention clock | false | false | false | true | true | endedAt amendment requires audited Product Owner process |
| playwright.pilot-hosted.config.ts | defineConfig [NEW] | PILOT-GAP-002 | NEW_FILE_CANDIDATE | hosted-only guarded Playwright configuration | prevents emulator/production target confusion | true | false | true | false | true | test-only |
| tests/e2e/pilot-app-check-hosted.spec.ts | HOSTED-01..06 [NEW] | PILOT-GAP-002,PILOT-GAP-003 | TEST_ONLY | six exact hosted App Check/replay/idempotency cases | hosted boundary evidence | true | false | true | false | true | test-only |
| functions/src/pilotReadiness/__tests__/retention.emulator.test.ts | RETENTION-01..06 [NEW] | PILOT-GAP-004 | TEST_ONLY | synthetic retention boundary, exclusion and restart tests | destructive control proof | false | false | false | true | false | test-only |
| functions/src/pilotReadiness/__tests__/securityAlerts.emulator.test.ts | ALERT-01..08 [NEW] | PILOT-GAP-005 | TEST_ONLY | eight critical event detection/redaction/gate tests | alert coverage | false | false | false | true | false | test-only |
| package.json | dependencies.react-router-dom | PILOT-GAP-007 | ALLOW_IMPLEMENTATION_CANDIDATE | upgrade to patched React Router 7.18.2 or later approved 7.x | remove GHSA-qwww-vcr4-c8h2 | false | false | true | false | true | rollback only with documented security acceptance |
| functions/package.json | overrides.fast-xml-parser [NEW] | PILOT-GAP-007 | ALLOW_IMPLEMENTATION_CANDIDATE | pin transitive parser to 5.10.1 | remove GHSA-8r6m-32jq-jx6q | false | false | false | true | false | rollback only with storage-path prohibition and security acceptance |
| firestore.rules | entire file | ALL | PROHIBITED | NO_RULES_CHANGE_REQUIRED_FOR_FIRST_HARDENING | preserve default deny | false | false | false | true | false | zero diff required |
| src/routes/** and src/components/** | all UI | ALL | PROHIBITED | no Pilot UI or direct read | prevents scope expansion | false | false | false | false | false | zero diff required |
