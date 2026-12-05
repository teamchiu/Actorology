---
name: actorology-questionnaire-contract
description: Audit Actorology questionnaire wording and field contracts across question IDs, codebooks, schemas, APIs, TypeScript, Firebase, UI, dashboards, fixtures, tests, reports, exports, and research variables. Use for any questionnaire, scale, field, alias, or contract change.
---

# Actorology Questionnaire Contract

Use `$actorology-governance-guard` first. Audit before editing. Do not rename or repurpose an existing field merely to make surfaces appear consistent.

## Traceability workflow

Build an exact mapping for every affected item across:

- user-facing wording and locale;
- question ID and field name;
- codebook and construct;
- JSON Schema and API contract;
- TypeScript type;
- Firebase/storage contract;
- UI and dashboard;
- fixtures and tests;
- report and export;
- research variable and analysis convention.

Check field-name consistency, scale direction, anchors, recall window, missing codes, required state, skip logic, legacy aliases, privacy class, production visibility, and every contract version.

Classify each mismatch as blocking, migration-sensitive, research-only, or documentation-only. Preserve submitted records and legacy values. Any migration requires a separate versioned plan, synthetic validation, rollback, and explicit authority; never perform one implicitly.

Output a traceability matrix, evidence paths, unresolved conflicts, and a disposition. Do not claim parity for uninspected consumers.
