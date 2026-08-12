# Future Write Architecture

> DESIGN ONLY. WRITE EXECUTION NOT AUTHORIZED. MIGRATION NOT AUTHORIZED. BACKFILL NOT AUTHORIZED. DEPLOYMENT NOT AUTHORIZED. PRODUCTION DATA ACCESS NOT AUTHORIZED.

This is a boundary design, not runtime code.

| boundary | input | authority | validation | failureMode | auditEvent | rollbackImplication |
| --- | --- | --- | --- | --- | --- | --- |
| Actor Client | canonical client submission candidate | UNTRUSTED_INPUT | transport shape only | CANONICAL_VALIDATION_FAILED | INGRESS_REJECTED | none; no write |
| Existing Auth | auth context | IDENTITY_SOURCE | authenticated principal | AUTHENTICATION_NOT_VERIFIED | AUTH_GATE_REJECTED | none; no write |
| Server Authority Verification | auth, role, approval, project, consent evidence | SERVER_ONLY | all verification gates true | WRITE_REJECTED_BY_AUTHORITY_GATE | AUTHORITY_GATE_RESULT | none; no write |
| Canonical Request Validation | untrusted client payload plus server context | ACRDC_PINNED_VALIDATOR | version, pair, union, additional properties | CANONICAL_VALIDATION_FAILED | VALIDATION_RESULT | none; no write |
| Idempotency Gate | five-element scope and payload digest | SERVER_ONLY | same-key behavior | IDEMPOTENCY_CONFLICT | IDEMPOTENCY_OUTCOME | prevent duplicate or conflicting write |
| Future Write Coordinator | verified canonical candidate | NOT_AUTHORIZED | phase and execution authorization | IMPLEMENTATION_NOT_AUTHORIZED | COORDINATOR_BLOCKED | remain legacy-only |
| Canonical Store | server record candidate | FUTURE_NOT_AUTHORIZED | server-owned record contract | CANONICAL_WRITE_FAILED | CANONICAL_WRITE_RESULT | design-specific reconciliation |
| Optional Legacy Compatibility Write | approved compatibility projection only | FUTURE_NOT_AUTHORIZED | no unsafe mapping or composite | LEGACY_COMPATIBILITY_FAILED | LEGACY_WRITE_RESULT | compensation or legacy-only fallback per matrix |

## Atomicity and compensation

- **singleTransaction**: Possible only if both records share one Firestore database and transaction limits; current endpoint/document design is legacy-specific and no canonical collection exists.
- **batchedWrite**: May provide atomic commit without reads, but cannot replace authority, consent, idempotency or validation gates.
- **separateCompatibilityWrite**: Creates partial-failure risk and requires durable reconciliation design.
- **retryQueue**: Candidate only; requires privacy-safe payload handling, idempotency and operator runbook.
- **compensatingAction**: Never delete or rewrite submitted records automatically; mark reconciliation state and require authorized operator workflow.
- **implementationAuthorized**: false
