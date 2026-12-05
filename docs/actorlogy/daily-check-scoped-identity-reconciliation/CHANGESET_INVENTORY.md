# Daily Check Scoped Identity Reconciliation

Uncommitted, non-authoritative audit evidence. No source/Manifest pin changes; no stage, commit, deployment, migration or cloud mutation authorized by this report.

29 intended files: 12 runtime, 13 test, 1 emulator harness, 2 release-audit, 1 documentation. Audit evidence added in this phase is separate from this implementation hash set.

| Path | Baseline status | Class | SHA-256 |
|---|---|---|---|
| docs/qa/ACTOROLOGY_DEMO_QA.md | MODIFIED | DOCUMENTATION | `624df25575b556facc33ed4568277e8faa31d41651dfb7810a2b48ab63e2d19f` |
| functions/src/dailyCheckIdentity.ts | UNTRACKED | RUNTIME_IMPLEMENTATION | `3102022745f2108d3ecb08603cc4cc5e8f07ababecb90c009ee450d3ba6f40c0` |
| functions/src/dailyCheckStorageMode.ts | UNTRACKED | RUNTIME_IMPLEMENTATION | `3bf6649f2fca22a84c34e6e8b9ec142ea33399b7dfa39b2832789005740dd1eb` |
| functions/src/middleware.ts | MODIFIED | RUNTIME_IMPLEMENTATION | `f22021c4281f5165661df1c57e70bf868bbb1eee1f61b24c74d7b833d4e2dbb2` |
| functions/src/routes/me.ts | MODIFIED | RUNTIME_IMPLEMENTATION | `c7e57631703de40de8b0ceb6b2e66475fe8decd9a39658711d28ae920b9d62a5` |
| playwright.daily-check.config.ts | UNTRACKED | TEST | `3593f27ec3c6f1ec0b8eb1addc53421e759ec3c26207b6ce0a8178d723a9f352` |
| scripts/daily-check-audit-identity.mjs | UNTRACKED | RELEASE_AUDIT | `7d3e085ce4266ac000136dc395574e3e3461d5047b003ecb316c419aec65e947` |
| scripts/daily-check-emulator-run.mjs | UNTRACKED | LOCAL_EMULATOR_HARNESS | `e4463520d528bbbf4d85213b680ff0a8c802054eb6ab4a1bdd3213989bc492d7` |
| scripts/release-audit.mjs | MODIFIED | RELEASE_AUDIT | `b8ca44a4d009dffb19be286820d208379bd697b2fc96814878c640fcbaebf50b` |
| src/__tests__/dailyCheckAuditId.test.ts | UNTRACKED | TEST | `517ac4f48931bfb0759e9088a78a9212a37fd51528230a60319cfceefe2abad8` |
| src/__tests__/dailyCheckDirectWriteGuard.test.ts | UNTRACKED | TEST | `4ffd49b80b0e3b443b0f93104f198c112d2442342b7a371ee6f08baa5f35170d` |
| src/__tests__/dailyCheckIdentity.test.ts | UNTRACKED | TEST | `55d37f71c7158bb4f48e1ae1e3515fc208d13bb89af7c478638e97080623327e` |
| src/__tests__/dailyCheckLookup.test.ts | UNTRACKED | TEST | `f66cba72602401c0696a7aad789db795bccc484182c379bba74367258bfb29bf` |
| src/__tests__/dailyCheckOnlineIdentity.test.tsx | UNTRACKED | TEST | `2c03b6158ad4188bc8358751420cf85b7de075422fdf344bf571e43a26437379` |
| src/__tests__/dailyCheckResponseIdentity.test.ts | UNTRACKED | TEST | `db1db11a79bbf24f0aa952e847a8d7b63125a820151b76c88a6b6a994ef65526` |
| src/__tests__/dailyCheckStorageMode.test.ts | UNTRACKED | TEST | `17d2aa06438126425eb0cc9731105d39d62a32e770aef836ced79f598c00b81c` |
| src/firebase/config.ts | MODIFIED | RUNTIME_IMPLEMENTATION | `f0525985ca5228e74f444da4a1bf233aa668a96a1fa8d0b70920cb4efd8379c5` |
| src/routes/me/checkin.tsx | MODIFIED | RUNTIME_IMPLEMENTATION | `7fef40fb9610733492f36e12a697cd373a75a4b3b9d2975880af8c9048b9cf5f` |
| src/routes/me/flow.tsx | MODIFIED | RUNTIME_IMPLEMENTATION | `45e20f93427328c87a8aad2e1d19ac5c70672945adcec8e3129f7b3f8647f40c` |
| src/services/checkinSubmission.ts | MODIFIED | RUNTIME_IMPLEMENTATION | `3a111f395392650b10d2862d885b32ad78f6cc925cea6551510c556b98efdbf2` |
| src/services/firebaseService.ts | MODIFIED | RUNTIME_IMPLEMENTATION | `e2a209b0a9cbdf21a7eb9e9071dd79463d871b37468f6de30745756141ff10b1` |
| src/services/growthService.ts | MODIFIED | RUNTIME_IMPLEMENTATION | `3fbee6e5298ee9ce9b365dec901820589c515693b3711e4e2172ea03c62ac272` |
| src/stores/useOfflineQueueStore.ts | MODIFIED | RUNTIME_IMPLEMENTATION | `09fa567a6e3168ad43f46b4a2be2891eca6692b6bc2ada01723ac5c45ac01e02` |
| src/utils/encryptedQueueStorage.ts | MODIFIED | RUNTIME_IMPLEMENTATION | `b958ddd0a22c4724daa628cd6dc8c5e189b8d946a5e5314ced3c19c9f71fb819` |
| tests/daily-check-identity.integration.test.ts | UNTRACKED | TEST | `0e3009c3235771197bad4bf8e358f2df18c4bf38dfc2db88081d965037e31049` |
| tests/daily-check-rolling.integration.test.ts | UNTRACKED | TEST | `b16e07e5a4834a39eea96e0d25ef102e7cb40e47adb9fbf0b91b0b8621a8e4e6` |
| tests/daily-check-rollout.integration.test.ts | UNTRACKED | TEST | `cbb42267560616f4bd846706b5a361aa91e31e666e7cb8c602b271b4c44c4732` |
| tests/daily-check.vitest.config.ts | UNTRACKED | TEST | `481f946b1e966cb0be18156ee017f557192ecb14d7878d7b23bb3cab45d1788c` |
| tests/e2e/daily-check-offline.spec.ts | UNTRACKED | TEST | `4c19054d8ef4b235fa7ca2d8f92c8352007494b3cef6e5a494cd562bab566076` |

Excluded categories: functions/lib/** and test-results output = GENERATED; all other exclusions in WORKTREE_BASELINE = UNRELATED. No excluded file is promoted into Daily Check scope. No files staged.

