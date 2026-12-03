# Offline and cold-offline regression

`node scripts/pilot-daily-check-rate-limit-regression.mjs cold` passed **17/17**, retries=0, in the actual Edge persistent-profile + local Auth/Firestore/Functions + built PWA harness, with server PILOT_IDEMPOTENT_ONLY and existing LEGACY_COMPAT test storage. No cold-offline runtime, original tests/configuration or original evidence was edited. A disposable exact test copy relocates only screenshot output paths; a disposable configuration relocates results and sets the unchanged webServer working directory. All deadlines and worker counts remain original.

Five REAL_BROWSER_REAL_EMULATOR journeys cover new local completion, partial resume, pending cold restart, membership revocation and consent revocation. Positive reconnects have actual POST responses (not fulfilled mocks), one authoritative document and one explicit emulator-only candidate, authority-first ordering, exact authoritative identity and verified Home completion. Revocations are rejected by fresh current server preflight, POST/write/candidate=0 and encrypted pending answers remain.

Eight REAL_BROWSER_OFFLINE_LOCAL cases cover corrupt bootstrap, wrong actor/bootstrap/draft, wrong production draft, misleading connection hint, missing key, shell update and first-time device denial. Four SYNTHETIC_MOCK negative response cases cover 429/503/500/identity mismatch; these are explicitly not actual backend fault evidence. The shell-update case also retains its existing labeled synthetic local static-resource fault.

Re-open and ordinary offline reload, encrypted partial/pending restoration, current authorization recheck and real reconnect ACK all retain their previous behavior. Prior `docs/actorlogy/actor-cold-offline/` reports/screenshots and `artifacts/actor-cold-offline/` evidence were not replaced. New results/screenshots are exclusively in this correction's artifact directory.

Focused UNIT/DOM regression passed 154 tests across 15 files, including the new 21 limiter/route tests and existing Morning, identity/response/storage, encryption key safety, actor offline bootstrap, actor UX and secure queue behavior. Full unit run: 484 PASS / 89 SKIP; SKIP is not PASS and dedicated actual emulator/browser execution is reported separately.

This is local synthetic acceptance, not real actor data, mobile OS-wide certification, Hosted App Check validation or production activation. Support delivery remains a separate release blocker.
