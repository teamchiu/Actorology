# Governance invariants
- Re-read AGENTS.md, AGENTS.override.md, docs/actorlogy/spec-manifest.json, and docs/actorlogy/CODEX_HANDOFF.md for each task. Phase status and authorization are not durable memory facts.
- Product-direction authorities: docs/actorlogy/HUMAN-APPROVAL-001_v1.3.0_Governance-Activation.md and docs/actorlogy/OWNER-DECISION-001_PCI-and-Prediction-Product-Direction_v1.0.0.md.
- Match the task to the applicable HUMAN-APPROVAL document and exact permitted file/behavior scope. Historical scoped approvals do not collectively authorize arbitrary implementation. Review, implementation, independent audit, cloud mutation, Hosted E2E, and deployment are separate authorities.
- Manifest implementation_allowlist is distinct from research/provisional documentation permissions. AUTHORITATIVE_PRODUCT_DIRECTION does not itself authorize runtime implementation or real-data use. Legacy, superseded, rejected, archive, and old Supabase documents are not implementation authority.
- Preserve Firebase Authentication, existing local changes, legacy records, and submitted-record immutability. Use synthetic data within authorized validation.
- Actor data is self-only; no cross-actor or cross-project access. Production-role views exclude individual responses, Body Map, Comment, and Priority.
- PCI product direction is approved; calculation models remain research candidates without separate validation/authority. No injury probability, fit-to-shoot, actor ranking, unvalidated health/readiness claims, or Production individual scores.
- Support Request is independent of Daily Check and PCI; daily_check_incomplete and support_event_submitted are distinct. Staff shadow states must not leak through actor-facing outputs.
- Before application changes, establish the required repository audit/gap matrix. For final evidence and scope checks, use `mem:task_completion`.
