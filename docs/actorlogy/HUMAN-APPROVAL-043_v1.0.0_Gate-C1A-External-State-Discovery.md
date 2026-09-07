# HUMAN-APPROVAL-043 v1.0.0

## Actorlogy Gate C1A
## External App Check State Discovery Authorization

Product Owner: 강민균
Date: 2026-09-07 KST
Status: ACTIVE

## Parent

Gate C1 External App Check Change Review

Commit:
c31a32dc58b83561c5e7e21d217a92b0f6ff0fc2

Current status:
BLOCKED

## Purpose

Resolve hidden external-state uncertainty before any reCAPTCHA Enterprise
key creation or Firebase App Check registration.

This is a DIAGNOSTIC EXTERNAL CHANGE ONLY.

## Exact Target

Project:
actorlogy-pilot-kr-01

Project Number:
157749312265

Firebase Web App:
Actorlogy Pilot Web

App ID:
1:157749312265:web:4a1035e9f5fb5dda9c31d8

## Authorized External Mutations

Temporarily enable only:

1. firebaseappcheck.googleapis.com
2. recaptchaenterprise.googleapis.com

Only for external-state discovery.

After read-only discovery, restore both APIs to their
pre-gate DISABLED state.

## Authorized Read-Only Discovery

After API enablement inspect:

- exact reCAPTCHA Enterprise key inventory
- exact Firebase App Check Enterprise config
- exact Firebase App Check service/enforcement configuration
- service identities or Google-managed side effects created by enablement
- exact current IAM permissions required for later change

No key/config/service mutation is authorized.

## Forbidden

- reCAPTCHA key creation
- key update
- key deletion
- App Check recaptchaEnterpriseConfig PATCH
- App Check enforcement change
- App Check service PATCH
- IAM binding mutation
- tokenVerifier binding
- src/**
- functions/src/**
- env files
- Firestore
- Authentication
- Hosting
- Functions deployment
- real Pilot data
- Push/PR/Merge/Deploy

## Credential Safety

Do not persist or print:

- OAuth access token
- refresh token
- authorization code
- credential object

If REST authentication is required, tokens may exist only in process memory.

## Required Discovery Outcomes

Determine exactly:

A. Whether a reCAPTCHA Enterprise key already exists.

B. Whether the approved Web App already has a
RecaptchaEnterpriseConfig and, if so, its current:
- siteKey
- tokenTtl
- minValidScore

C. Whether any App Check service/resource policy is already enforced.

D. Whether temporary API enablement creates any Google-managed
service identity or other persistent side effect.

E. Whether APIs return to DISABLED after discovery.

## Rollback Research Boundary

The audit must explicitly record that the documented
RecaptchaEnterpriseConfig API currently provides GET/PATCH but no DELETE.

Do not claim exact "unregistered state" rollback is available unless
supported by newly discovered official evidence.

## Final Decision

PASS if external hidden state is now known and both APIs are restored.

Expected:

GATE C1A EXTERNAL STATE DISCOVERY PASS

HIDDEN EXTERNAL STATE RESOLVED

SERVICE PERMISSION EVIDENCE RESOLVED

APIS RESTORED TO PRE-GATE STATE

Then Gate C1 Review may be corrected.

Still false:

RECAPTCHA ENTERPRISE KEY CREATION AUTHORIZATION
APP CHECK CONFIG UPDATE AUTHORIZATION
APP CHECK ENFORCEMENT AUTHORIZATION
IAM CHANGE AUTHORIZATION
HOSTED E2E AUTHORIZATION
FUNCTIONS DEPLOYMENT AUTHORIZATION
HOSTING DEPLOYMENT AUTHORIZATION
PRODUCTION PILOT AUTHORIZATION