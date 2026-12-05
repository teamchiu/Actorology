# HUMAN-APPROVAL-042 v1.0.0

## Actorlogy Gate C1
## External App Check Change Review

Product Owner: 강민균
Date: 2026-09-04 KST
Status: ACTIVE

## Parent Frozen Gate

Gate C0 Independent Implementation Audit:

GATE C0 ENTERPRISE PROVIDER INDEPENDENT IMPLEMENTATION AUDIT PASS

GATE C0 IMPLEMENTATION FINAL ACCEPTED AND FROZEN

Parent commit:

f8c871e384e5073652c2d350042667bb562c6828

## Purpose

Review, specify and freeze the exact Google Cloud / Firebase changes
required to register Actorlogy Pilot Web with Firebase App Check using
reCAPTCHA Enterprise.

THIS GATE IS REVIEW ONLY.

No Google Cloud or Firebase mutation is authorized.

## Exact Target

Project ID:
actorlogy-pilot-kr-01

Project Number:
157749312265

Environment:
PILOT

Firebase Web App:
Actorlogy Pilot Web

Firebase App ID:
1:157749312265:web:4a1035e9f5fb5dda9c31d8

Platform:
WEB/PWA only

## Proposed App Check Architecture

Provider:
reCAPTCHA Enterprise

Key:
one dedicated key for the approved Pilot Web App

Key platform:
WEB

Integration:
SCORE / score-based

Challenge:
DISABLED

Domain verification:
ENABLED

Allow-all-domains:
FALSE

localhost on production key:
FORBIDDEN

## Proposed Hosted Domain Set

Primary:

actorlogy-pilot-kr-01.web.app

Secondary Firebase Hosting origin candidate:

actorlogy-pilot-kr-01.firebaseapp.com

The review must determine whether both origins should be authorized.

Preferred decision:

Authorize both default Firebase Hosting origins if both can serve the
same Pilot application after deployment.

Do not authorize unrelated/custom domains.

Future custom domains require separate approval.

## Proposed App Check Registration Policy

Firebase App:
exactly the approved Pilot Web App only

Provider:
reCAPTCHA Enterprise

Token TTL candidate:
1 hour

Risk threshold candidate:
0.5

Enforcement:
OFF

Metrics observation:
required before any future enforcement decision

## Local Development Policy

Production Enterprise key must not contain localhost.

Local development/testing must use:

- existing emulator behavior
- approved App Check debug mechanism when separately required

Do not weaken production key domain verification for local development.

## API Review

Determine exact need/current status for:

- recaptchaenterprise.googleapis.com
- firebaseappcheck.googleapis.com

Review exact enablement order.

Do not enable either API in Gate C1 Review.

## IAM Review

Review permissions required to:

- enable required APIs
- create reCAPTCHA Enterprise Web key
- register Firebase App Check provider

Do not change IAM.

Do not grant broad permanent roles unless demonstrably required.

roles/firebaseappcheck.tokenVerifier is NOT part of this Gate C1 change.

Runtime principal/tokenVerifier work remains a separate later IAM gate.

## Required Change Sequence Candidate

1. Pre-change read-only identity check.
2. Verify exact Pilot project.
3. Enable reCAPTCHA Enterprise API if required.
4. Enable Firebase App Check API if required.
5. Create one score-based Enterprise Web key.
6. Verify exact domain restrictions.
7. Register exact Pilot Web App with Enterprise provider.
8. Set TTL to approved value.
9. Set risk threshold to approved value.
10. Keep enforcement OFF.
11. Read back configuration.
12. Add Enterprise site key to local ignored `.env.pilot`.
13. Build locally.
14. Do NOT deploy.
15. Independently audit external state.

Review must verify whether this sequence is technically correct before
freezing it.

## Rollback Review

Define rollback for each mutation separately:

- API enablement
- Enterprise key
- App Check registration/configuration
- local Pilot site-key configuration

Rollback must not delete or affect:

- Firebase project
- Firestore database
- Authentication
- Pilot Web App registration
- Gate B infrastructure

## Security Requirements

- exact project scoping on every command/API call
- no use of repository default project
- no credential/token output
- no allow-all-domains
- no localhost
- no checkbox/challenge key
- no secret/private key in repository
- no production enforcement
- no IAM tokenVerifier binding
- no deploy

## Not Authorized

- API enablement
- reCAPTCHA key creation
- App Check provider registration
- App Check enforcement
- IAM mutation
- `.env.pilot` mutation
- src/** mutation
- functions/src/** mutation
- Rules mutation
- dependency mutation
- Hosting deployment
- Functions deployment
- Firestore mutation
- Auth user creation
- real Pilot data

## Required Deliverables

Produce:

1. CURRENT_EXTERNAL_STATE_INVENTORY.md
2. RECAPTCHA_ENTERPRISE_KEY_SPEC.md
3. HOSTED_DOMAIN_DECISION.md
4. APP_CHECK_REGISTRATION_SPEC.md
5. TTL_THRESHOLD_DECISION.md
6. API_ENABLEMENT_PLAN.md
7. PERMISSION_IAM_REVIEW.md
8. EXACT_CHANGE_SEQUENCE.md
9. ROLLBACK_PLAN.md
10. SECURITY_BOUNDARY_REVIEW.md
11. EXTERNAL_CHANGE_ACCEPTANCE_PLAN.md
12. C1_LIMITATIONS.md
13. FINAL_REVIEW_EVIDENCE.md
14. machine-readable artifact JSON

## Final Decision

PASS only if the external change can be executed deterministically
without changing current Firebase resource/data authority.

Expected:

GATE C1 EXTERNAL APP CHECK CHANGE REVIEW PASS

EXTERNAL CHANGE PLAN FROZEN

ELIGIBLE FOR GATE C1 EXTERNAL CHANGE AUTHORIZATION

Still false:

APP CHECK EXTERNAL CHANGE AUTHORIZATION
RECAPTCHA ENTERPRISE KEY CREATION AUTHORIZATION
IAM CHANGE AUTHORIZATION
APP CHECK ENFORCEMENT AUTHORIZATION
HOSTED E2E AUTHORIZATION
FUNCTIONS DEPLOYMENT AUTHORIZATION
HOSTING DEPLOYMENT AUTHORIZATION
PRODUCTION PILOT AUTHORIZATION