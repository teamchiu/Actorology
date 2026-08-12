# ADR Write Migration 001

> DESIGN ONLY. WRITE EXECUTION NOT AUTHORIZED. MIGRATION NOT AUTHORIZED. BACKFILL NOT AUTHORIZED. DEPLOYMENT NOT AUTHORIZED. PRODUCTION DATA ACCESS NOT AUTHORIZED.

## Decision

Current authority remains `LEGACY_RUNTIME_UNCHANGED`. Future canonical authority is `NOT_AUTHORIZED`. Keep legacy authoritative through any separately authorized trial; canonical promotion requires reconciled evidence and explicit cutover approval. No authority transition occurs in Step 2D.

## Candidates

- LEGACY_REMAINS_PRIMARY_DURING_TRIAL
- CANONICAL_PRIMARY_AFTER_RECONCILIATION
