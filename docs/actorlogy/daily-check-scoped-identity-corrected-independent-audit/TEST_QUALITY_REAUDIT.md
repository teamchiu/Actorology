# Corrected independent Daily Check audit

2026-09-27. Uncommitted audit-only evidence under the latest Product Owner attachment. No implementation/test/Manifest changes, stage, commit, push, PR, merge, deploy, cloud mutation or migration. Historical BLOCKED audit is preserved.

## 37. Test Quality Matrix

18 invariants mapped in TEST_QUALITY_REAUDIT.md. Scoped 20-request completion and universal retry/privacy/key-material claims explicitly partial; static proof distinguishes absence of mutation from unverified load reliability.

## 38. Focused Correction Tests

8 files / 58 PASS; repeated in this audit.

## 39. Browser Concurrency E2E

Actual Edge key-race suite 6 PASS; additional native Edge existing-key/ciphertext-byte preservation 3 rounds PASS.

## 40. Scoped Emulator

FAIL twice: each 13 PASS / 1 FAIL. A/H 20 HTTP requests abort at 55-second fetch timeout; server 500 observed. Cause unestablished; not certified infrastructure-only. No duplicate assertion reached.

## 41. Compat Emulator

5 PASS, real Functions/Auth/Firestore emulators.

## 42. Rolling Emulator

6 PASS, real Functions/Auth/Firestore emulators.

## 43. Rules Emulator

7 PASS, real Firestore Rules emulator.

## 44. Application Browser E2E

PASS: actual Edge + real Auth/Firestore/Functions, 1 application offline/reload/error/verified-sync test (26.5s).

## 45. Full Unit Tests

47 files / 397 PASS; 5 files / 66 SKIP. SKIP is not PASS.

## 46. Lint

PASS, npm.cmd run lint, exit 0.

## 47. Build

PASS, npm.cmd run build, exit 0; existing Browserslist/plugin timing warnings.

## 48. Functions TypeScript

PASS, npm.cmd exec tsc -- --project functions/tsconfig.json --noEmit, exit 0; no functions/lib output writes.

## 49. git diff --check

PASS exit 0; existing LF/CRLF warnings only.

| # | Invariant | Coverage | Independent evidence |
|---|---|---|---|
| 1 | capability cannot bypass authorization | COVERED | Six independent real emulator auth cases; rejected writes/candidate 0; spoof ignored. |
| 2 | missing userId rejected | COVERED | dailyCheckResponseIdentity and online tests; strict submitDailyCheck validator. |
| 3 | same-identity dual-write prevented | PARTIALLY_COVERED | Rolling mixed-race PASS and read-both transaction static proof; Scoped 20-request test times out. Critical local acceptance is BLOCKED. |
| 4 | old client cannot legacy-write after dc2 | COVERED | Rolling/scoped stale guard executable regressions. |
| 5 | wrong-production legacy not reused | COVERED | Storage-mode tests, real scoped/compat/rolling cases. |
| 6 | SCOPED rejects incapable | COVERED | Real scoped response503/write0/candidate0 cases. |
| 7 | candidate after acceptance | PARTIALLY_COVERED | Static route ordering and rejected-path tests; 20-concurrent scoped postconditions not reached. |
| 8 | 503 draft preserved | COVERED | Queue/application Edge intercepted error path. |
| 9 | 503 no unbounded retry | PARTIALLY_COVERED | Finite flush/no api fetch retry/no worker API sync independently traced; bounded browser regression; no unlimited-duration stress claim. Static proof sufficient for current paths. |
| 10 | device date cannot override server date | COVERED | Real request old client date ignored; response validator/device-skew regressions. |
| 11 | P1 cannot qualify P2 | COVERED | Rolling growth-mission integration and lookup tests. |
| 12 | dc2 Rules cross-production | COVERED | Real scoped Rules privacy cases plus canonical-deny suite. |
| 13 | direct saveCheckin runtime blocked | COVERED | Static executable reference guard; no runtime caller. |
| 14 | same-context first-key concurrency | COVERED | Native Edge 20 first saves repeated3. |
| 15 | multi-tab first-key concurrency | COVERED | Native Edge two-page deterministic candidate barrier repeated3; reloadboth. |
| 16 | existing-key stability | COVERED | Native Edge multi-page and independent same-context20, three rounds, generate/replace0. |
| 17 | decrypt ciphertext preservation | COVERED | Native typed failure + independent byte-hash equality three rounds; healthy20 remain. |
| 18 | plaintext/key-material safety | PARTIALLY_COVERED | Native marker checks + nonextractable key/static no export/log/send; bounded supported path sufficient, not universal forensic assertion. |

Exact executed suite commands and counts recorded in artifact. SKIP66 is not PASS. No mocks substitute for required actual Edge/emulator evidence. Full external release-audit script NOT RUN. Executable first-key and multitab proof exists; scoped stress postconditions remain unverified. Timeout is a test execution failure, not a proven functional duplicate assertion or certified infrastructure-only flake.

