# Idempotency Re-Audit

Status: `PASS`

The frozen scope remains the five-part tuple:

```text
authenticatedActorId
verifiedProjectId
productionDayKey
questionnaireVersion
idempotencyKey
```

The SHA-256 scope and logical payload hash implementation did not change in `331ac8d..f0b5329`. The corrected ordering only changes when the existing coordinator is called.

The freshly executed 38-test Emulator suite revalidated:

- same scope/key + same payload → `SAME_LOGICAL_SUBMISSION`, one record;
- same scope/key + changed payload → `IDEMPOTENCY_CONFLICT`;
- different actor + same key → independent records;
- different project + same key → independent records;
- concurrent identical requests → one logical record;
- concurrent mutated requests → one success and one conflict.

The independent invalid-Legacy probes additionally demonstrated that duplicate and concurrent idempotency keys do not reach Canonical idempotency when Legacy acceptance fails. No ordering-induced race or new Candidate-only record was observed.

