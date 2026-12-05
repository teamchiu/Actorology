# Rollback Design

> DESIGN ONLY. WRITE EXECUTION NOT AUTHORIZED. MIGRATION NOT AUTHORIZED. BACKFILL NOT AUTHORIZED. DEPLOYMENT NOT AUTHORIZED. PRODUCTION DATA ACCESS NOT AUTHORIZED.

Rollback execution is unauthorized. Target: LEGACY_ONLY; scope: separately authorized trial cohort and version only; reconciliation required: true; operator approval required: true; maximum ambiguity: ZERO_UNEXPLAINED_STATE. Privacy boundary violation action: IMMEDIATE_BLOCK.

## Triggers

- unexpected validation divergence
- partial dual-write
- idempotency conflict rate
- authority verification regression
- version mismatch
- schema drift
- privacy boundary violation
