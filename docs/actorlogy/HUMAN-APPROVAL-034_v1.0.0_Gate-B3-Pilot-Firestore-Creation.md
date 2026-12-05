# HUMAN-APPROVAL-034 v1.0.0

## Actorlogy Gate B3 — Pilot Firestore Database Creation

Product Owner: 강민균
Date: 2026-09-03 KST
Status: ACTIVE

Target Project:
actorlogy-pilot-kr-01

Authorized:

Create exactly one Firestore database:

Database ID:
(default)

Edition:
STANDARD

Mode:
FIRESTORE_NATIVE

Location:
asia-northeast3

Location Display:
Seoul

Delete Protection:
ENABLED

Not Authorized:

- test/production documents
- collections
- users
- actor data
- project data
- Rules modification
- Auth configuration
- Storage creation
- App Check
- IAM custom binding
- Functions deployment
- Hosting deployment

If database already exists:
STOP.

If requested location differs from asia-northeast3:
STOP.

If creation fails:
STOP.

Do not create another database ID.

GATE B4 AUTHORIZATION = NOT ACTIVE
IAM CHANGE AUTHORIZATION = NOT ACTIVE
HOSTED APP CHECK E2E AUTHORIZATION = NOT ACTIVE
PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
DEPLOYMENT AUTHORIZATION = NOT ACTIVE