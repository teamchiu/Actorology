# HUMAN-APPROVAL-044 v1.0.0

## Actorlogy Gate C1
## External App Check Change Review Correction After C1A Discovery

Product Owner: 강민균
Date: 2026-09-07 KST
Status: ACTIVE

## Parent C1 Review

Commit:

c31a32dc58b83561c5e7e21d217a92b0f6ff0fc2

Previous status:

GATE C1 EXTERNAL APP CHECK CHANGE REVIEW BLOCKED

## C1A Discovery Evidence

Commit:

e0de19d139287717555255e7f7765750f667fc4a

C1A final status:

GATE C1A EXTERNAL STATE DISCOVERY PASS

HIDDEN EXTERNAL STATE RESOLVED

SERVICE PERMISSION EVIDENCE RESOLVED

APIS RESTORED TO PRE-GATE STATE

## Exact External State

Project:
actorlogy-pilot-kr-01

Project Number:
157749312265

Web App:
Actorlogy Pilot Web

App ID:
1:157749312265:web:4a1035e9f5fb5dda9c31d8

reCAPTCHA Enterprise keys:
0

App Check Enterprise siteKey:
ABSENT

App Check Enterprise token TTL:
3600s default state

App Check Enterprise minValidScore:
0.5 default state

App Check enforcement/service/resource records:
0

APIs after discovery:
DISABLED

IAM project policy:
unchanged

Bound Google-managed identity:
unchanged

Unbound service-account inventory:
UNVERIFIED

## Review Correction Decision

The original requirement for exact rollback to a completely
UNCONFIGURED/ABSENT App Check Enterprise configuration is not technically
guaranteed by the documented Firebase App Check REST API.

The documented RecaptchaEnterpriseConfig resource provides:

- batchGet
- get
- patch

and does not provide a delete operation.

Therefore:

DO NOT CLAIM EXACT ABSENCE ROLLBACK.

This limitation must be represented as a one-way metadata transition.

## Risk-Control Strategy

Split the external change into two independently authorized mutations.

### Gate C1B — Reversible Preparation

May later authorize only:

1. Enable required APIs.
2. Create one approved reCAPTCHA Enterprise score-based Web key.
3. Read back exact key configuration.
4. Keep App Check Enterprise config UNCONFIGURED.
5. Keep enforcement OFF.
6. Do not modify `.env.pilot`.
7. Independently audit key state.

If the key is wrong before App Check registration:

- stop
- delete/recreate key if independently authorized and safe
- App Check config remains UNCONFIGURED

### Gate C1C — One-Way Metadata Registration

Must require a separate explicit Product Owner authorization.

May later authorize:

PATCH exact Firebase App Check RecaptchaEnterpriseConfig

with:

siteKey = exact approved C1B key
tokenTtl = 3600s
riskAnalysis.minValidScore = 0.5

This Gate must explicitly acknowledge:

EXACT UNCONFIGURED STATE ROLLBACK IS NOT GUARANTEED.

Safe operational rollback after registration shall prioritize:

- enforcement remains OFF
- no Hosted deployment
- no Functions deployment
- remove/withhold local Pilot site-key use
- stop external rollout
- retain dormant registered metadata/key unless a separately reviewed
  safe rollback is available

Do not automatically delete a key that is still referenced by
RecaptchaEnterpriseConfig.

## Domain Decision

Freeze approved key domains to:

actorlogy-pilot-kr-01.web.app
actorlogy-pilot-kr-01.firebaseapp.com

No localhost.

No wildcard.

No allow-all-domains.

No custom domain.

## Key Specification

Dedicated Pilot key only.

Display name candidate:

Actorlogy Pilot Web App Check

Platform:
WEB

Integration:
SCORE

allowAllDomains:
FALSE

Allowed domains:
exact approved domain set

Challenge key:
FALSE

## App Check Registration Candidate

Exact Web App only:

1:157749312265:web:4a1035e9f5fb5dda9c31d8

Provider:
reCAPTCHA Enterprise

TTL:
3600s

minValidScore:
0.5

Enforcement:
OFF

## Permission Decision

C1A confirmed all required Product Owner permissions.

No additional IAM role is authorized or required for C1B planning.

roles/firebaseappcheck.tokenVerifier remains outside this Gate.

## Residual Service Account Limitation

Separate IAM service-account inventory returned HTTP 403.

Therefore:

UNBOUND_SERVICE_ACCOUNT_SIDE_EFFECT = UNVERIFIED

This is retained as a documented residual limitation.

It is not treated as a C1 blocker because:

- project IAM policy was unchanged
- bound Google-managed identity set was unchanged
- no key/config/enforcement/IAM mutation occurred
- APIs returned to pre-gate DISABLED state

Do not claim absence of unbound Google-managed service identities.

## Not Authorized

- API enablement
- Enterprise key creation
- Enterprise key deletion
- App Check PATCH
- App Check enforcement
- IAM mutation
- `.env.pilot` mutation
- Runtime mutation
- Rules mutation
- Firestore/Auth mutation
- Hosted E2E
- Functions deployment
- Hosting deployment
- Production Pilot

## Required Corrected Final Decision

PASS only if the corrected design explicitly preserves the non-deleteable
metadata limitation and two-phase mutation boundary.

Expected:

GATE C1 EXTERNAL APP CHECK CHANGE REVIEW CORRECTION PASS

C1 EXTERNAL CHANGE PLAN FINAL ACCEPTED AND FROZEN

HIDDEN EXTERNAL STATE BLOCKER RESOLVED

SERVICE PERMISSION BLOCKER RESOLVED

EXACT ABSENCE ROLLBACK LIMITATION ACCEPTED AS DESIGN CONSTRAINT

ELIGIBLE FOR GATE C1B ENTERPRISE KEY PREPARATION AUTHORIZATION

Still false:

APP CHECK CONFIG UPDATE AUTHORIZATION
APP CHECK ENFORCEMENT AUTHORIZATION
IAM CHANGE AUTHORIZATION
HOSTED E2E AUTHORIZATION
FUNCTIONS DEPLOYMENT AUTHORIZATION
HOSTING DEPLOYMENT AUTHORIZATION
PRODUCTION PILOT AUTHORIZATION