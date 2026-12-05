# Independent Daily Check Implementation / Security Audit

Audit-only, uncommitted evidence. Synthetic/local validation only. No functional edits, Manifest pin updates, stage, commit, cloud changes, migration or deployment. Latest user audit instruction is the task-specific authority; historical approvals do not expand it.

| Invariant | Coverage | Evidence / limitation |
|---|---|---|
| capability bypasses authorization | COVERED | 7 independent extracted production-handler negative probes; zero DB calls (not full HTTP auth E2E). |
| missing userId accepted | COVERED | dailyCheckResponseIdentity old-server fail-closed test. |
| same identity dual write | COVERED | storage decision table; real mixed 20-request transaction race; identity duplicate rejection. |
| old client legacy after dc2 | COVERED | rolling/scoped real HTTP rejection and no legacy duplicate. |
| wrong production reused | COVERED | unit, compat/rolling/scoped emulator and browser mixed lookup. |
| SCOPED_DC2 incapable client | COVERED | safe-mode unit and real HTTP stale rejection. |
| candidate before authoritative accept | PARTIALLY_COVERED | Executable corruption/rate/transaction/stale failure assertions; static route call-site proof after commit/validated existing record. No mutation testing of success ordering. |
| 503 destroys queue | COVERED | unit and actual browser intercepted 503 retains encrypted item/cache absent. |
| 503 unbounded retry | PARTIALLY_COVERED | apiClient one fetch, flush finite eligible loop, useOfflineSync online/unlock events only; Workbox caches fonts only. Static proof sufficient for no self-scheduled retry; no extended soak. |
| device date overrides server | COVERED | unit +/-day, midnight and delayed response; HTTP body 1999 date ignored. |
| P1 qualifies P2 growth | COVERED | rolling emulator mixed-production mission eligibility. |
| dc2 cross-production Rules leak | COVERED | scoped real Rules query/get denies unauthorized project/actor/Production role. |
| direct saveCheckin reachable | COVERED | static runtime scanner; Serena references empty. |
| concurrent first-key offline persistence | NOT_COVERED | Existing tests lack scenario; independent actual Edge probe FAIL twice. Blocks acceptance. |

Critical candidate ordering/no self-scheduled retry partial coverage is supplemented with direct finite call-graph proof, not reported as full E2E coverage. Authentication negative probe deliberately mocks DB to fail if accessed; Firebase Auth transport validity is not exercised by that probe. First-key encryption race lacks existing automated regression and new audit probe fails twice; final acceptance BLOCKED regardless of existing suite passes.

| Command | PASS | SKIP | FAIL | Exit |
|---|---|---|---|---|
| `npm.cmd test -- --maxWorkers=2 <seven Daily Check test paths>` | 55 | 0 | 0 | 0 |
| `npm.cmd test -- --maxWorkers=2` | 394 | 65 | 0 | 0 |
| `node scripts/daily-check-emulator-run.mjs` | 14 | 0 | 0 | 0 |
| `node scripts/daily-check-emulator-run.mjs --compat` | 5 | 0 | 0 | 0 |
| `node scripts/daily-check-emulator-run.mjs --rolling` | 6 | 0 | 0 | 0 |
| `node scripts/daily-check-emulator-run.mjs --rules` | 7 | 0 | 0 | 0 |
| `node scripts/daily-check-emulator-run.mjs --browser` | 1 | 0 | 0 | 0 |
| `npm.cmd run lint` | PASS | n/a | 0 | 0 |
| `npm.cmd run build` | PASS | n/a | 0 | 0 |
| `npm.cmd exec tsc -- --project functions/tsconfig.json --noEmit` | PASS | n/a | 0 | 0 |
| `git diff --check` | PASS | n/a | 0 | 0 |

Full unit: 46 files passed / 4 skipped. Focused: seven files, 55 tests. SKIP never counted PASS. Full external release-audit NOT RUN. Standard Browser E2E one PASS does not override independent key-race FAIL. No functional assertion failure in existing suites; additional probe failed the two-draft persistence invariant, not infrastructure. Existing metadata-lookup, outdated Functions package, Browserslist and colour-env warnings remain; no upgrade performed. Initial Windows rg glob invocation failed diagnostically; corrected bounded directory/glob searches, no file edits.

