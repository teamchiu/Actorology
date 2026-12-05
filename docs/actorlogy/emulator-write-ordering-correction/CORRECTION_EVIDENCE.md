# Step 2F EWAA Ordering Correction Evidence

## Endpoint probes

| Probe | HTTP | Legacy | Canonical | Result |
| --- | ---: | ---: | ---: | --- |
| EWAA-001 pre-fix | 400 | 0 | `0 -> 1` | FAIL reproduced |
| EWAA-001 post-fix | 400 | 0 | `0 -> 0` | PASS |
| EWAA-005 server gate OFF | 200 | 1 | `0 -> 0` | PASS |

The probes ran only against Auth, Functions, and Firestore emulators under
`demo-actorology-step2f`, using synthetic `.invalid` identities.

## EWAA regression matrix

| ID | Evidence | Result |
| --- | --- | --- |
| EWAA-001 | valid Canonical + invalid Legacy returns `INVALID_DAILY_CHECK_perceivedRecovery`; both stores remain 0 | PASS |
| EWAA-002 | rejected invalid Legacy write state returns 500 before sidecar; Canonical remains 0; source-order validator pins transaction-before-sidecar | PASS |
| EWAA-003 | Legacy success + Canonical success produces Legacy 1 and Canonical 1 | PASS |
| EWAA-004 | forced invalid idempotency state produces Legacy 1, Canonical 0, HTTP 200, unchanged public Legacy body, `LEGACY_ONLY_OPERATOR_REVIEW_REQUIRED` | PASS |
| EWAA-005 | server gate OFF resists body/query/header/cookie manipulation; Legacy 1 and Canonical 0 | PASS |

The official emulator command passed 38/38 tests: all previous 31 Step 2F
assertions plus seven EWAA scenario/invariant assertions. Observable
`CANDIDATE_ONLY` states were zero.

## Idempotency regression

- same logical retry: PASS, one Canonical logical record;
- mutated retry: PASS, existing 409 conflict semantics retained;
- different actors with the same key: PASS, two isolated records;
- different projects with the same key: PASS, two isolated records;
- concurrent identical request: PASS, one logical record;
- concurrent mutated request: PASS, one 200 and one 409.

## Full validation

- `npm run emulator-write:check-scope`: PASS; unauthorized runtime diff 0.
- `npm test`: 30 files, 284 passed, 32 skipped, 0 failed.
- `npm run lint`: PASS.
- `npm run build`: PASS.
- `npm --prefix functions run build`: PASS.
- migration-design validate/drift: PASS.
- shadow validate/drift: PASS.
- read-adapter validate/drift: PASS.
- questionnaire validate/drift: PASS.
- contract validate/drift: PASS.
- registry validate/drift: PASS.

## Frozen isolation

Committed functional diff from `6477fce` is limited to:

- `functions/src/routes/me.ts`;
- `functions/src/writePath/__tests__/canonicalWrite.emulator.test.ts`;
- `scripts/emulator-canonical-write-scope-check.mjs`.

AMR, ACRDC, AQD, ARRA, Shadow, AWMD, AWPIR, `functions/src/writePath/**`
production implementation, Actor UI, Staff UI, Firestore Rules, Storage Rules,
`firebase.json`, and `.firebaserc` have committed diff 0.

Production implementation allowlist change: 0.

Production, migration, backfill, deployment, push, and real-data operations: 0.
