# Gate C1 Final Review Evidence

Status: **BLOCKED**. Finalized 2026-09-07 under HUMAN-APPROVAL-042, REVIEW ONLY.

Parent: `f8c871e384e5073652c2d350042667bb562c6828`.
Branch: `review/gate-c1-external-app-check-change-v0.1`.

Cloud evidence dated 2026-09-04 verified exact Pilot project/sole Web App.
Both APIs DISABLED; keys/config/enforcement UNVERIFIED. Project permission test
granted 9/9; service-resource enablement permission unverified. No Sep-07 cloud
refresh is claimed.

## Decisions and blockers

Proposal: one WEB/SCORE Enterprise key, exact two Hosting domains, domain
verification ON, no localhost/allow-all/challenge, TTL 3600s, threshold 0.5,
enforcement OFF. No guessed key ID. Exact-resource command/API proposals and
read-back recorded; unsupported service-describe replaced with documented GET.
Domain matching includes subdomains, not an exact-origin security boundary.

- C1-B01: API-disabled registration/enforcement cannot be verified.
- C1-B02: full restoration of absent registration/API state not established.
- C1-B03: service-level servicemanagement.services.bind evidence missing.

See C1_LIMITATIONS.md and ROLLBACK_PLAN.md for closure requirements. No blocker
is waived by local validation. Future authority must resolve or explicitly
accept appropriate residual risks; no mutation is approved here.

## Local evidence

Same C1 execution, completed before interruption on 2026-09-04:

| Command | Result |
| --- | --- |
| npm test | exit 0; 38 files PASS / 1 skipped; 338 tests PASS / 40 skipped |
| npm run lint | exit 0 |
| npm run build | exit 0 |
| npm --prefix functions run build | exit 0 |
| tsc -b | exit 0 |
| vite build --mode pilot | exit 0; local only, not hosted E2E |

Warnings: stale Browserslist data and Vite plugin timing warning. Skips are not
PASS. Dated results reused, not represented as Sep-07 runs. Only review files
changed during finalization. On 2026-09-07: npm run lint exit 0; scope PASS;
package validator PASS (1129 checks including 553 hashes); independent PowerShell
hash audit 553 entries / 0 mismatches. Direct protected worktree diff 0 and
all non-registry Manifest fields unchanged. Existing Pilot bundle contains the
exact project ID and App ID (boolean-only scan); this is not an attestation test.

## Scope and handoff

23 selected files: HAP-042, 13 documents, JSON artifact, five scripts,
AGENTS.override.md, CODEX_HANDOFF.md and spec-manifest.json. Twenty C1 registry
entries have all three authorities false. Implementation allowlist and existing
registry entries unchanged except two approved governance document hashes.

Runtime/Rules/UI/Firebase config/dependencies/frozen C0 committed diff zero.
Pre-existing .env.example and four tracked functions/lib files are hash-pinned
by scope script. Untracked functions/lib, .agents and agency-agents remain
outside commit. Ignored .env.pilot not edited.

Requested commit title: `docs: freeze gate c1 external app check change review`.
This snapshots the BLOCKED review record, not an approved execution plan.
No push/PR/merge/deploy/cloud mutation/real-data access occurred.

`GATE C1 EXTERNAL APP CHECK CHANGE REVIEW BLOCKED`

`EXTERNAL CHANGE PLAN NOT FROZEN`

`EXTERNAL CHANGE ELIGIBILITY BLOCKED`

APP CHECK EXTERNAL CHANGE AUTHORIZATION = FALSE

RECAPTCHA ENTERPRISE KEY CREATION AUTHORIZATION = FALSE

IAM CHANGE AUTHORIZATION = FALSE

APP CHECK ENFORCEMENT AUTHORIZATION = FALSE

HOSTED E2E AUTHORIZATION = FALSE

FUNCTIONS DEPLOYMENT AUTHORIZATION = FALSE

HOSTING DEPLOYMENT AUTHORIZATION = FALSE

PRODUCTION PILOT AUTHORIZATION = FALSE

## HAP-044 corrected final section

The BLOCKED result above is the original C1 decision and is not rewritten.
C1A later resolved hidden state and permission evidence. HAP-044 accepts the
remaining exact-absence rollback limitation as a design constraint and freezes
the C1B key-only / C1C one-way-registration separation. The authoritative
corrected result is recorded in
`firebase-pilot-gate-c1-review-correction/CORRECTED_FINAL_REVIEW_EVIDENCE.md`.
