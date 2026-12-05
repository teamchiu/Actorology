# Source and contract conventions
- TypeScript strict checking is enabled. Browser config rejects unused locals/parameters; Functions additionally requires noImplicitReturns. Match each file's existing formatting; root ESLint config and application files differ in semicolon style.
- React components use PascalCase; stores/hooks use use-prefixed names. Existing application imports distinguish type-only imports where needed.
- ESLint uses recommended TypeScript, React Hooks, and React Refresh rules. Its ignore list includes dist, functions/lib, chiu-scene-ready, public, and the bundled Node directory; root lint does not cover those trees.
- Canonical registry source: shared/measurement-registry/master-registry.json, with types.ts alongside it. scripts/registry-export.mjs generates browser and Functions measurement adapters plus documentation/artifacts.
- Canonical runtime contract source: shared/runtime-data-contract/canonical-runtime-data-contract.v0.1.schema.json. scripts/runtime-contract-export.mjs generates src/contracts/runtimeDataContract.generated.ts and functions/src/contracts/runtimeDataContract.generated.ts plus documentation.
- Do not hand-edit generated outputs. Changes to source/generator/output sets require applicable approval; use check-drift commands to detect divergence without regeneration.
- ACRDC-001 / ACRDC-0.1-DRAFT are the approved runtime-contract identifiers. Preserve questionnaire, scale, runtime, and report version traceability.
- Generated type availability does not grant runtime integration or data-access authority; consult `mem:governance/core` for scope.
