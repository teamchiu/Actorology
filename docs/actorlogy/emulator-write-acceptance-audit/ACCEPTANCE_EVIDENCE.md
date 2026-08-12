# Acceptance Evidence

## Commands and results

| Evidence | Result |
| --- | --- |
| `npm run emulator-write:check-scope` | PASS; unauthorized runtime diff 0 |
| Official Auth + Functions + Firestore emulator suite | 31/31 PASS under `demo-actorology-step2f` |
| Endpoint-order synthetic emulator probe | FAIL; canonical `0 -> 1`, legacy `0`, HTTP 400 |
| Client gate-manipulation emulator probe | PASS; canonical `0 -> 0`, legacy `0 -> 1` |
| `npm test` | 30 files; 283 passed, 26 skipped, 0 failed |
| `npm run lint` | PASS |
| `npm run build` | PASS |
| `npm --prefix functions run build` | PASS |
| migration-design validate/drift | PASS |
| shadow validate/drift | PASS |
| read-adapter validate/drift | PASS |
| questionnaire validate/drift | PASS |
| contract validate/drift | PASS |
| registry validate/drift | PASS |
| Step 2E write-review drift | `NOT_APPLICABLE_AFTER_AUTHORIZED_IMPLEMENTATION` |

## Static acceptance evidence

- Runtime hashes are recorded in `STEP-2F-FINAL-LIMITATIONS.md`.
- Feature gates are server-process environment only; three non-write gates are literal false.
- Strict validator rejects unknown and server-owned fields, readiness/risk/prediction/composite outputs, support fields, and Body Region ANSWERED.
- Emulator store names are `__emulator_canonical_daily_checks` and `__emulator_canonical_idempotency` only.
- Canonical helper never writes the legacy `checkins` collection.
- Reconciliation contains no delete, overwrite, legacy update, identity rewrite, or missing inference.

## Audit completeness

The official suite does not contain the legacy-invalid/canonical-valid ordering case. The independent audit probe supplies that missing layer and is the reason the final gate fails despite the official suite passing.

