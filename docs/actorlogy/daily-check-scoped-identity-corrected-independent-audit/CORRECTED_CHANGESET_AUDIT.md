# Corrected independent Daily Check audit

2026-09-27. Uncommitted audit-only evidence under the latest Product Owner attachment. No implementation/test/Manifest changes, stage, commit, push, PR, merge, deploy, cloud mutation or migration. Historical BLOCKED audit is preserved.

## 4. Current Intended File Inventory

Baseline 180 dirty files: 78 intended (32 implementation + 46 evidence), 31 unrelated, 71 generated. This audit adds 15 evidence files only.

## 5. Manifest Mismatch Revalidation

696 registered entries, missing 0, known mismatches 4, unexplained 0. Each expected hash equals HEAD; current changes are Daily Check scoped identity/local-port/error mapping. Canonical hash integrity is not PASS on this dirty candidate; reconciliation is explained, no rehash.

## 6. App Check Workstream Separation

NOT_FOUND: provider/siteKey/cloud/enforcement/IAM mutation. Existing unrelated C1C approval and env dirty preserved.

## 51. Audit-Introduced Functional Diff

0; all 32 implementation hashes and baseline dirty bytes preserved. Only new audit evidence allowed; final byte verification required.
### src/services/checkinSubmission.ts

Classification: CURRENT_DAILY_CHECK_INTENDED_CHANGE.

Manifest/HEAD SHA256: 6ba72bdf634a8cdb164558604d3ac506cb5d88380a0c7a5e7d489056a7842040

Current SHA256: 3a111f395392650b10d2862d885b32ad78f6cc925cea6551510c556b98efdbf2

### src/stores/useOfflineQueueStore.ts

Classification: CURRENT_DAILY_CHECK_INTENDED_CHANGE.

Manifest/HEAD SHA256: 636db3a3c96a6ca0afc14dbf98a85f3ba41297ec54205a239968ee9a79000dcc

Current SHA256: 09fa567a6e3168ad43f46b4a2be2891eca6692b6bc2ada01723ac5c45ac01e02

### functions/src/middleware.ts

Classification: CURRENT_DAILY_CHECK_INTENDED_CHANGE.

Manifest/HEAD SHA256: 712179d369b64f4b76884a568a404cd6b92c1d4a36f4a44c94791e500cbc55f9

Current SHA256: f22021c4281f5165661df1c57e70bf868bbb1eee1f61b24c74d7b833d4e2dbb2

### src/firebase/config.ts

Classification: CURRENT_DAILY_CHECK_INTENDED_CHANGE.

Manifest/HEAD SHA256: 727a36df84a826bedf4e189d37c4f2dd15a6aee66294b3f834eee1300a5f3ba5

Current SHA256: f0525985ca5228e74f444da4a1bf233aa668a96a1fa8d0b70920cb4efd8379c5

Encrypted storage corrected hash: 70edc41cfc664439aef5aa23f3131657251ebde8ff6daaff633a64f5c38aa5ca. It is in the 32-file snapshot, not a canonical Manifest mismatch. No Manifest hash promotion. The four actual diffs respectively add strict identity checks, validated queue caching/error preservation, sterile error mappings, and local emulator ports; provider and authority remain unchanged.

- RECONCILIATION_EVIDENCE: docs/qa/ACTOROLOGY_DEMO_QA.md — 624df25575b556facc33ed4568277e8faa31d41651dfb7810a2b48ab63e2d19f
- RUNTIME_BACKEND: functions/src/dailyCheckIdentity.ts — 3102022745f2108d3ecb08603cc4cc5e8f07ababecb90c009ee450d3ba6f40c0
- RUNTIME_BACKEND: functions/src/dailyCheckStorageMode.ts — 3bf6649f2fca22a84c34e6e8b9ec142ea33399b7dfa39b2832789005740dd1eb
- RUNTIME_BACKEND: functions/src/middleware.ts — f22021c4281f5165661df1c57e70bf868bbb1eee1f61b24c74d7b833d4e2dbb2
- RUNTIME_BACKEND: functions/src/routes/me.ts — c7e57631703de40de8b0ceb6b2e66475fe8decd9a39658711d28ae920b9d62a5
- BROWSER_E2E: playwright.daily-check-key-race.config.mjs — 547d756568c17026e40cdcd55edc51b1a945990c26f8003c4b4becea390c79bb
- BROWSER_E2E: playwright.daily-check.config.ts — 3593f27ec3c6f1ec0b8eb1addc53421e759ec3c26207b6ce0a8178d723a9f352
- RELEASE_AUDIT: scripts/daily-check-audit-identity.mjs — 7d3e085ce4266ac000136dc395574e3e3461d5047b003ecb316c419aec65e947
- EMULATOR_HARNESS: scripts/daily-check-emulator-run.mjs — e4463520d528bbbf4d85213b680ff0a8c802054eb6ab4a1bdd3213989bc492d7
- RELEASE_AUDIT: scripts/release-audit.mjs — b8ca44a4d009dffb19be286820d208379bd697b2fc96814878c640fcbaebf50b
- UNIT_TEST: src/__tests__/dailyCheckAuditId.test.ts — 517ac4f48931bfb0759e9088a78a9212a37fd51528230a60319cfceefe2abad8
- UNIT_TEST: src/__tests__/dailyCheckDirectWriteGuard.test.ts — 4ffd49b80b0e3b443b0f93104f198c112d2442342b7a371ee6f08baa5f35170d
- UNIT_TEST: src/__tests__/dailyCheckIdentity.test.ts — 55d37f71c7158bb4f48e1ae1e3515fc208d13bb89af7c478638e97080623327e
- UNIT_TEST: src/__tests__/dailyCheckLookup.test.ts — f66cba72602401c0696a7aad789db795bccc484182c379bba74367258bfb29bf
- UNIT_TEST: src/__tests__/dailyCheckOnlineIdentity.test.tsx — 2c03b6158ad4188bc8358751420cf85b7de075422fdf344bf571e43a26437379
- UNIT_TEST: src/__tests__/dailyCheckResponseIdentity.test.ts — db1db11a79bbf24f0aa952e847a8d7b63125a820151b76c88a6b6a994ef65526
- UNIT_TEST: src/__tests__/dailyCheckStorageMode.test.ts — 17d2aa06438126425eb0cc9731105d39d62a32e770aef836ced79f598c00b81c
- UNIT_TEST: src/__tests__/encryptedQueueKeySafety.test.ts — 01d2ad20fc84b03d2200175a4e2e1cf8aacfbaa52e53073f6034a30b4eaea1b8
- RUNTIME_CLIENT: src/firebase/config.ts — f0525985ca5228e74f444da4a1bf233aa668a96a1fa8d0b70920cb4efd8379c5
- RUNTIME_CLIENT: src/routes/me/checkin.tsx — 7fef40fb9610733492f36e12a697cd373a75a4b3b9d2975880af8c9048b9cf5f
- RUNTIME_CLIENT: src/routes/me/flow.tsx — 45e20f93427328c87a8aad2e1d19ac5c70672945adcec8e3129f7b3f8647f40c
- RUNTIME_CLIENT: src/services/checkinSubmission.ts — 3a111f395392650b10d2862d885b32ad78f6cc925cea6551510c556b98efdbf2
- RUNTIME_CLIENT: src/services/firebaseService.ts — e2a209b0a9cbdf21a7eb9e9071dd79463d871b37468f6de30745756141ff10b1
- RUNTIME_CLIENT: src/services/growthService.ts — 3fbee6e5298ee9ce9b365dec901820589c515693b3711e4e2172ea03c62ac272
- RUNTIME_CLIENT: src/stores/useOfflineQueueStore.ts — 09fa567a6e3168ad43f46b4a2be2891eca6692b6bc2ada01723ac5c45ac01e02
- ENCRYPTION_RUNTIME: src/utils/encryptedQueueStorage.ts — 70edc41cfc664439aef5aa23f3131657251ebde8ff6daaff633a64f5c38aa5ca
- INTEGRATION_TEST: tests/daily-check-identity.integration.test.ts — 0e3009c3235771197bad4bf8e358f2df18c4bf38dfc2db88081d965037e31049
- INTEGRATION_TEST: tests/daily-check-rolling.integration.test.ts — b16e07e5a4834a39eea96e0d25ef102e7cb40e47adb9fbf0b91b0b8621a8e4e6
- INTEGRATION_TEST: tests/daily-check-rollout.integration.test.ts — cbb42267560616f4bd846706b5a361aa91e31e666e7cb8c602b271b4c44c4732
- INTEGRATION_TEST: tests/daily-check.vitest.config.ts — 481f946b1e966cb0be18156ee017f557192ecb14d7878d7b23bb3cab45d1788c
- BROWSER_E2E: tests/e2e/daily-check-key-race.spec.mjs — 9d186134dcfc5db7fba1d19290a394bf84e4ebfbd602e2b03ed10400356b0cc5
- BROWSER_E2E: tests/e2e/daily-check-offline.spec.ts — 4c19054d8ef4b235fa7ca2d8f92c8352007494b3cef6e5a494cd562bab566076

