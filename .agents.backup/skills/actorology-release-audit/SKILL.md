---
name: actorology-release-audit
description: Audit Actorology release candidates and official-document packages for manifest integrity, hashes, precedence, versions, schemas, tests, feature flags, rollback, prohibited capabilities, data use, Firebase changes, migrations, and deployment status. Use before any release, governance promotion, migration, or authoritative document activation.
---

# Actorology Release Audit

Use `$actorology-governance-guard` first. This skill audits; it does not commit, push, merge, deploy, migrate, or promote authority.

## Audit checklist

Verify with direct evidence:

- manifest JSON parses and active IDs/versions are coherent;
- every allowlisted and registered file exists;
- recorded SHA-256 hashes match;
- document IDs are unique;
- classifications and precedence match active authority;
- versions and effective dates are coherent;
- legacy records remain preserved;
- proposals and research candidates remain separated from implementation authority;
- schemas validate and tests have current evidence;
- feature flags and rollback paths exist where required;
- prohibited capabilities remain absent;
- real actor data was not used;
- Firebase, Firestore, Functions, database, and migration changes are fully disclosed;
- production deployment status is known and authorized.

Inspect the worktree so unrelated or pre-existing changes are not attributed to the audit.

## Verdicts

Use `PASS` only for checks directly verified in the current run. Otherwise use `FAIL`, `BLOCKED`, `NOT RUN`, `NOT APPLICABLE`, or `UNVERIFIED`, with evidence and remediation.

Never convert product direction or research-candidate status into implementation authority. A clean documentation audit does not authorize app implementation, production data use, migration, or deployment.
