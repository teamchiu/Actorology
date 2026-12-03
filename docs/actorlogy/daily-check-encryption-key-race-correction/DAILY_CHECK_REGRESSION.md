# Daily Check regressions
Commands actually run and final results:
- npm.cmd test -- --maxWorkers=2 src/__tests__/encryptedQueueKeySafety.test.ts src/__tests__/dailyCheckResponseIdentity.test.ts src/__tests__/dailyCheckStorageMode.test.ts src/__tests__/dailyCheckIdentity.test.ts src/__tests__/dailyCheckOnlineIdentity.test.tsx src/__tests__/dailyCheckLookup.test.ts src/__tests__/dailyCheckAuditId.test.ts src/__tests__/dailyCheckDirectWriteGuard.test.ts: 58 PASS / 8 files.
- node scripts/daily-check-emulator-run.mjs: scoped 14 PASS.
- node scripts/daily-check-emulator-run.mjs --compat: 5 PASS.
- node scripts/daily-check-emulator-run.mjs --rolling: 6 PASS; exit 0. Expected negative HTTP 500/503 logs are assertions, not suite failures. Shutdown SIGKILL is emulator teardown, not functional failure.
- node scripts/daily-check-emulator-run.mjs --rules: 7 PASS.
- node scripts/daily-check-emulator-run.mjs --browser: 1 PASS.
- npm.cmd test -- --maxWorkers=2: 397 PASS, 66 SKIP, 0 FAIL; 47 passed/5 skipped files.
- npm.cmd run lint: exit 0.
- npm.cmd run build: final exit 0. Interim run failed TS1294 (parameter property/erasableSyntaxOnly); constructor changed to explicit readonly field assignment, then rerun passed. Existing Browserslist stale warning remains.
- npm.cmd exec tsc -- --project functions/tsconfig.json --noEmit: exit 0.
- git diff --check: exit 0 (line-ending warnings only).
429/503 preserve drafts; 422 documented terminal behavior and mismatch no-completion are covered by focused existing tests; browser additionally covers 429/503/mismatch and verified delayed-sync date. No dc2/date authority, modes/capabilities, membership/auth, lookup/growth, canonical ordering, limiter or Rules code was changed by this correction.
