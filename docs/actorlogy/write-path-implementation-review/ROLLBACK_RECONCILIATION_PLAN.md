# Rollback and Reconciliation Plan

> REVIEW ONLY. IMPLEMENTATION NOT AUTHORIZED. PRODUCTION WRITE NOT AUTHORIZED. DEPLOYMENT NOT AUTHORIZED. MIGRATION NOT AUTHORIZED.

Operator-reviewed only: **YES**. Automatic destructive rollback: **NO**.

## Forbidden actions

- delete canonical record
- overwrite legacy record
- infer missing response
- rewrite actor identity

## Candidate locations

- functions/src/writePath/reconciliation.ts
- functions/src/writePath/types.ts
- functions/src/writePath/__tests__/canonicalWrite.emulator.test.ts

## States

- CONSISTENT
- LEGACY_ONLY
- CANDIDATE_ONLY
- IDEMPOTENCY_CONFLICT
- INDETERMINATE
- PRIVACY_BLOCK

## Procedure

Disable server gates, preserve both records and privacy-safe hashes, classify discrepancy, require authorized operator decision, and record a non-destructive audit outcome.
