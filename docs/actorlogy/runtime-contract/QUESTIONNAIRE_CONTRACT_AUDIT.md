# Step 2A Questionnaire Contract Audit

> **Development Contract Draft.** Runtime read/write, Firestore migration,
> production deployment, composite, prediction, production individual access,
> and real-user data use are not authorized. Questionnaire runtime work requires
> a separate Step 2B authorization; a write path requires a separate Step 2D
> authorization.

## Disposition

`ACRDC-001` / `ACRDC-0.1-DRAFT` is a static, transport-neutral contract derived from the
unchanged `AMR-1.0-DRAFT` Question–Field pairs. It is not Runtime UI parity,
Firestore parity, endpoint integration, migration authority, or production
activation.

## Traceability boundary

| Surface | Evidence | Step 2A disposition |
| --- | --- | --- |
| Wording and locale | `shared/measurement-registry/master-registry.json` | Referenced; not edited |
| Question ID and field | AMR 11 Question–Field pairs | Validator-enforced |
| JSON Schema | `shared/runtime-data-contract/canonical-runtime-data-contract.v0.1.schema.json` | Authoritative static source |
| Client TypeScript | `src/contracts/runtimeDataContract.generated.ts` | Generated type-only; not imported by Runtime UI |
| Functions TypeScript | `functions/src/contracts/runtimeDataContract.generated.ts` | Generated type-only; not imported by endpoints |
| Synthetic fixtures | `shared/runtime-data-contract/fixtures/**` | Synthetic-only valid/invalid validation |
| Reports and exports | `docs/actorlogy/runtime-contract/**`, `artifacts/runtime-contract/**` | Deterministic generated artifacts |
| Firestore and Rules | No Step 2A diff | Not inspected as implementation parity; unchanged |
| Research variables | AMR traceability entries | Referenced only; no calculation or prediction |

## Known contract differences

The v1.2 questionnaire uses legacy/runtime names such as `fatigue`,
`physical_discomfort`, `burden_tension`, `support_request`, `body_map_entries`,
`preferred_check_time`, and `actor_comment`. AMR uses candidate canonical names
including `fatigue_current`, `physical_discomfort_current`,
`shooting_related_burden`, `support_request_status`, `body_region_events`,
`preferred_support_timing`, and `support_request_note`.

These differences are **migration-sensitive**. Step 2A does not rename fields,
convert records, import the new contract into Runtime UI, or claim semantic
equivalence. Legacy aliases remain governed by the AMR alias matrix.

`global_condition_anchor` and `perceived_production_load` remain
**research-only/static references**. Their presence in a schema vocabulary does
not authorize live collection or Runtime exposure.

## Missingness and scale checks

- Every response is exactly `ANSWERED` with `value`, or `MISSING` with
  `missingCode`.
- Value and Missing Code cannot coexist.
- Numeric range, step, enum anchor, text length, questionnaire version, and
  per-question Missing Code are checked against AMR.
- Body Region and Direct Support Request remain separate draft contracts.
- No response is a score input, risk output, readiness result, prediction, or
  production-visible value.

## Uninspected consumers

No parity claim is made for existing Runtime components, API endpoints,
Firestore documents, dashboards, reports, exports outside the generated Step 2A
artifacts, or production systems. Connecting any of those consumers requires a
later explicit authorization and migration plan.
