# Idempotency Acceptance Audit

## Result

`PASS` for canonical idempotency behavior.

The scope digest contains exactly:

1. authenticated actor ID;
2. verified project ID;
3. production day key;
4. questionnaire version;
5. idempotency key.

The candidate record and idempotency record are created in one Firestore transaction. Existing scope with an identical payload hash returns `SAME_LOGICAL_SUBMISSION`; a changed payload returns `IDEMPOTENCY_CONFLICT`.

Verified emulator scenarios:

- same payload retry -> one logical canonical record;
- mutated retry -> 409 `IDEMPOTENCY_CONFLICT`;
- different actors with the same key -> isolated records;
- different projects with the same key -> isolated records;
- concurrent identical requests -> one record;
- concurrent mutated requests -> one success, one conflict, one record.

EWAA-001 can create a correctly idempotent but operationally invalid `CANDIDATE_ONLY` record before legacy validation. Idempotency PASS therefore does not resolve the final acceptance blocker.

