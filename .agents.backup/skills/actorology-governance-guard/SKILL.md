---
name: actorology-governance-guard
description: Enforce Actorology repository governance, authority, privacy, and implementation boundaries. Use for any Actorology official-document change, questionnaire change, PCI or prediction work, Firebase or data-structure change, release or migration task, or access-control change.
---

# Actorology Governance Guard

Apply this gate before proposing, editing, testing, or approving Actorology work.

## Authority workflow

1. Verify the repository root with `git rev-parse --show-toplevel`.
2. Read `AGENTS.override.md`.
3. Read the Product Owner records required by that override:
   - `docs/actorlogy/OWNER-DECISION-001_PCI-and-Prediction-Product-Direction_v1.0.0.md`
   - `docs/actorlogy/HUMAN-APPROVAL-001_v1.3.0_Governance-Activation.md`
4. Read `AGENTS.md`.
5. Read `docs/actorlogy/spec-manifest.json`.
6. Read `docs/actorlogy/CODEX_HANDOFF.md`.
7. Resolve every relevant authoritative document through the manifest allowlists and registry.
8. State the permitted scope, prohibited scope, data class, and manifest impact before changing files.
9. Inspect the current worktree and preserve unrelated user changes.

Treat missing files as `NOT FOUND`; never infer their contents. Apply the highest-precedence active authority. Do not treat a `RESEARCH_CANDIDATE` as authoritative or as runtime authority.

## Hard boundaries

- Do not use real actor data unless a later explicit authority permits it.
- Do not implement or expose real-actor PCI, actor-facing prediction, injury probability, fit-to-shoot decisions, actor ranking, or production individual scores.
- Preserve v1.2 privacy, security, access-control, record-integrity, and versioning gates.
- Keep Actor-to-Actor and cross-project access at zero; keep Production access to individual data at zero.
- Do not infer implementation permission from product direction, provisional documents, research candidates, synthetic fixtures, or validation plans.
- Do not alter Firebase, Firestore, Cloud Functions, databases, migrations, production systems, or existing records without explicit task-specific authority.
- Never access secrets or print sensitive configuration values.

## Disposition

Classify evidence and proposed documents only with manifest-recognized classifications. Report the authority consulted, files and data in scope, allowed and prohibited actions, validation performed, manifest impact, unresolved approvals, and truthful final disposition.

Stop before any action that needs authority not supplied by the active records.
