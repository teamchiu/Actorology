# HUMAN-APPROVAL-032 v1.0.0

## Actorlogy Gate B1 — Add Firebase To Dedicated Pilot Project

Product Owner: 강민균
Date: 2026-09-03 KST
Status: ACTIVE

## Exact Target

Project Display Name:
Actorlogy Pilot KR 01

Project ID:
actorlogy-pilot-kr-01

Project Number:
157749312265

Environment:
PILOT

## Authorized

Add Firebase services/configuration to exactly:

actorlogy-pilot-kr-01

Read back Firebase project status after completion.

## Expected Firebase-managed changes

Firebase may:

- add firebase:enabled project metadata/label
- enable Firebase-required APIs
- create Firebase-managed service accounts
- create/manage Firebase-related API key resources

These are authorized only as consequences of the official
"Add Firebase" operation.

## Not Authorized

- Web App registration
- Google Analytics enablement
- Firestore database creation
- Storage bucket creation
- Authentication provider configuration
- App Check provider registration
- App Check enforcement
- custom IAM binding
- roles/firebaseappcheck.tokenVerifier binding
- Functions deployment
- Hosting deployment
- Production/Pilot user data
- Migration
- Backfill

If CLI asks to enable Gemini:
NO

If Analytics configuration is offered:
DO NOT ENABLE

If a different project is selected or displayed:
STOP

If actorlogy-pilot-kr-01 cannot be selected:
STOP

Do not modify team-chiu-os, cinesync-os or product-os-c635a.

GATE B2 AUTHORIZATION = NOT ACTIVE
IAM CHANGE AUTHORIZATION = NOT ACTIVE
HOSTED APP CHECK E2E AUTHORIZATION = NOT ACTIVE
PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
DEPLOYMENT AUTHORIZATION = NOT ACTIVE