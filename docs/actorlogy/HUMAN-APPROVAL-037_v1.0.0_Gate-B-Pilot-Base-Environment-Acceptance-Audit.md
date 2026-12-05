# HUMAN-APPROVAL-037 v1.0.0

## Actorlogy Gate B — Pilot Base Environment Independent Acceptance Audit

Product Owner: 강민균
Date: 2026-09-03 KST
Status: ACTIVE

## Exact Target

Project:
actorlogy-pilot-kr-01

Project Number:
157749312265

Web App:
Actorlogy Pilot Web

Web App ID:
1:157749312265:web:4a1035e9f5fb5dda9c31d8

Firestore:
(default)

Firestore Location:
asia-northeast3

Authentication:
Firebase Authentication with Identity Platform

Approved Provider:
Email/Password only

## Purpose

Perform a READ-ONLY independent acceptance audit of Gate A2 through B5
before any App Check / IAM / deployment work begins.

## Must Verify

1. Project identity exact.
2. Billing enabled on approved billing account.
3. Firebase added to exact project.
4. Exactly one Firebase Web App exists.
5. No iOS/Android apps exist.
6. Firestore has exactly one `(default)` database.
7. Firestore location = asia-northeast3.
8. Firestore edition = STANDARD.
9. Firestore type = FIRESTORE_NATIVE.
10. Delete protection = ENABLED.
11. Authentication subtype = IDENTITY_PLATFORM.
12. Email sign-in enabled = true.
13. passwordRequired = true.
14. No unapproved sign-in provider enabled.
15. No Pilot Auth users created.
16. No Firestore Pilot documents created.
17. No Functions deployment.
18. No Hosting production deployment.
19. No App Check enforcement.
20. No custom tokenVerifier IAM binding.
21. Development Firebase project remains team-chiu-os.
22. Production Firebase project remains team-chiu-os.
23. Pilot build resolves actorlogy-pilot-kr-01.
24. Pilot build does not embed team-chiu-os.
25. `.env.pilot` remains Git ignored.
26. `.firebaserc` remains unchanged.
27. gcloud default project is not silently changed to Pilot.
28. Runtime / Rules / UI frozen sources unchanged.

## Audit Authority

READ-ONLY Google Cloud/Firebase inspection = ACTIVE

Cloud mutation = NOT ACTIVE
IAM mutation = NOT ACTIVE
App Check mutation = NOT ACTIVE
Deployment = NOT ACTIVE
Runtime implementation = NOT ACTIVE
Production Pilot = NOT ACTIVE

## Allowed Repository Changes

Only:

- docs/actorlogy/firebase-pilot-gate-b-acceptance/**
- artifacts/firebase-pilot-gate-b-acceptance/**
- scripts/firebase-pilot-gate-b-audit-*.mjs
- docs/actorlogy/spec-manifest.json
- AGENTS.override.md
- docs/actorlogy/CODEX_HANDOFF.md
- HUMAN-APPROVAL-037
- existing Gate A/B Product Owner approval files if already present and uncommitted

Do not modify Runtime, Rules, package dependencies, Firebase config,
.env.development, .env.production or .env.pilot.

## Final Gate

PASS only if all evidence is consistent.

Expected final declaration:

GATE B PILOT BASE ENVIRONMENT ACCEPTANCE AUDIT PASS
GATE B FINAL ACCEPTED AND FROZEN

ELIGIBLE FOR GATE C0 APP CHECK ENTERPRISE PROVIDER CORRECTION REVIEW

Still NOT ACTIVE:

APP CHECK EXTERNAL CHANGE AUTHORIZATION
IAM CHANGE AUTHORIZATION
HOSTED E2E AUTHORIZATION
FUNCTIONS DEPLOYMENT AUTHORIZATION
HOSTING DEPLOYMENT AUTHORIZATION
PRODUCTION PILOT AUTHORIZATION