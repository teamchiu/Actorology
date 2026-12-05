---
name: actorology-firebase-security
description: Review Actorology Firebase, Firestore, Authentication, Storage, Cloud Functions, offline data, and access-control designs against project-specific privacy and security gates. Use for Firebase configuration, rules, claims, project isolation, temporary access, logging, deletion, restore, or emulator-validation work.
---

# Actorology Firebase Security

Use `$actorology-governance-guard` first. Actorology authority overrides generic Firebase guidance.

## Required checks

- Actors can access only their own records.
- Staff access is restricted to assigned projects and TEAM CHIU scope.
- Actor-to-Actor and cross-project access remain zero.
- Production access to individual responses, body data, comments, and priority remains zero.
- Temporary access expires; emergency access is audited and revoked.
- Offline drafts are isolated by account and project and cleared or re-keyed on logout.
- Client-provided actor IDs, project IDs, roles, and scores are untrusted.
- Server-side identity, membership, authorization, validation, and version checks are enforced.
- Sensitive comments and personal data never enter analytics, session replay, logs, or exception payloads.
- Submitted records remain immutable; amendments, deletion, restore, retention, and rollback are auditable.

## Change boundary

Do not log in, select or create Firebase projects, change rules, deploy, seed, migrate, or access live data automatically. Provide a read-only review unless the user supplies separate explicit authority for a concrete change.

When a change is authorized, validate it first against synthetic data in an emulator or local environment. Verify the target is non-production before running tests. A passing emulator test does not authorize deployment.

Report the threat, affected principal and resource, expected allow/deny behavior, evidence inspected, test status, residual risk, and approvals still required.
