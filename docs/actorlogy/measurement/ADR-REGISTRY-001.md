# ADR-REGISTRY-001 — Canonical Master Registry Architecture

> Status: **Development Master Draft**. This registry records candidate contracts only. It does not establish actual validation, runtime migration, composite or prediction authority, production individual access, or Firebase record changes. Scale statuses remain explicit. Service processing and research use require separate authorization and consent. Legacy aliases do not authorize migration.

## Decision

Actorlogy Step 1 uses `shared/measurement-registry/master-registry.json` as the
single authoritative runtime data source and
`shared/measurement-registry/types.ts` as its strict TypeScript contract.

The JSON source is dependency-free, JSON-serializable, and usable without
React, Firebase, browser APIs, or Node-only APIs. Node is used only by the
development-time validator and deterministic exporter.

## Adapters

The exporter creates byte-deterministic adapters under:

- `src/measurement/`
- `functions/src/measurement/`

Both adapters are generated from the same source. They are not imported by
runtime UI or endpoint code in Step 1. The Functions files compile as isolated
registry modules and do not change endpoint behavior.

## Why generation is used

The frontend TypeScript project includes only `src`, while the Functions
project compiles `functions/src` to `functions/lib`. Directly importing a root
shared TypeScript module into both projects would expand compilation roots or
change Functions output layout. Generated adapters preserve the existing
build boundaries while keeping one editable data source.

## Drift prevention

`npm run registry:check-drift` reconstructs every adapter, artifact, and
generated measurement document in memory and compares it byte-for-byte with
the committed file. Unit tests also import both runtime registry objects and
compare them. No generated timestamp is used.

## Export policy

`artifacts/measurement/master-registry.amr-1.0-draft.json` contains only the
deterministic registry metadata, not the registry collections. It contains no
actor, staff, production, authentication, Firebase, or environment data.

## Consequences and boundaries

- Changes begin in the authoritative shared source, followed by export,
  validation, drift check, and review.
- Generated adapters and generated documents must not be edited manually.
- The active implementation manifest is unchanged; this Development Master
  Draft is not promoted into the runtime implementation allowlist.
- No item has completed actual validation and no `APPROVED_CORE` item exists.
- Runtime questionnaire migration, scoring, composite, cutoff, risk,
  prediction, production individual access, or legacy conversion remains
  unauthorized.
