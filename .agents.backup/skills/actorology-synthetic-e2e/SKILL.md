---
name: actorology-synthetic-e2e
description: Design and audit Actorology synthetic-only end-to-end fixtures and local or emulator validation for actor, staff, privacy, offline, intervention, and rollback flows. Use when an Actorology workflow needs E2E coverage without real actor data or production access.
---

# Actorology Synthetic E2E

Use `$actorology-governance-guard` first. Confirm the target is local or emulator-based before executing tests.

## Fixture rules

Use unmistakably synthetic identities and projects. Do not include real names, personal email addresses, phone numbers, project names, comments, body details, credentials, copied production records, or other sensitive content. Keep fixtures versioned and disposable.

## Required flow inventory

Cover the applicable flows:

- actor login candidate;
- project selection;
- daily check;
- independent support request event;
- incomplete daily check;
- offline draft;
- reconnect and retry with idempotency;
- intervention and outcome;
- Actor-to-Actor access denial;
- cross-project isolation;
- TEAM CHIU assignment scope;
- Production access denial;
- logout and draft isolation;
- rollback and recovery.

For each scenario define preconditions, synthetic roles and records, action, expected state transition, expected allow/deny result, audit evidence, cleanup, and rollback.

Do not claim E2E coverage for untested layers. Distinguish documentation tests, unit tests, emulator integration tests, browser E2E tests, and production checks. Never connect to production or use real actor data.
