# Questionnaire Red-Team Repository Audit v1.3.0

- Audit date: `2026-07-23`
- Scope: documentation, contracts, field names and conflict inventory
- App/Firebase modification: `none`
- Real actor data accessed: `none`

## Authoritative baseline

`docs/actorlogy/spec-manifest.json` declares `manifest_version = 1.2.0` and
`status = ACTIVE_IMPLEMENTATION_BASELINE`. No authoritative 1.3.x document was found.

## Allowlisted documents reviewed

- `CODEX_HANDOFF.md`
- `PRODUCT_BOUNDARY_v1.2.md`
- `QUESTIONNAIRE_v1.2.md`
- `RUNTIME_SHADOW_v1.2.md`
- `REPORT_v1.2.md`
- `PRIVACY_SECURITY_GATES_v1.2.md`
- `SCIENCE_DECISION_REPORT_v1.2.md`
- `VALIDATION_GATES_v1.2.md`
- `MIGRATION_RULES_v1.2.md`
- `legacy-supersession-register.csv`

Non-allowlisted documents were inventoried only and were not used as implementation authority.

## Existing implementation observations

The app currently contains legacy fields or concepts including:

- `perceivedRecovery`
- `mentalTension`
- `energyLevel`
- `focusArea`
- `sceneDemand`
- `readiness`
- `soreness`
- `stress`

The current code does not yet expose the full v1.2 canonical Daily Core as one verified contract.
Legacy readiness/status/report paths remain and existing v1.2 audits already classify these as P0 gaps.

## Documentation gap

The repository has no allowlisted Questionnaire Codebook JSON, JSON Schema, OpenAPI candidate,
formal Given–When–Then specification, or versioned Intervention/Outcome contract.

## Red-team conclusion

The compatible parts of the attachment may be retained as candidate documentation, but the proposed
0–100 PCI and prediction roadmap contradict the active product boundary and managed rules. The candidate
package therefore remains outside the implementation allowlist.

