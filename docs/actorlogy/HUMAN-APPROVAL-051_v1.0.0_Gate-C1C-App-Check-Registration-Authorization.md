# HUMAN-APPROVAL-051 v1.0.0

## Actorlogy Gate C1C
## Firebase App Check reCAPTCHA Enterprise Registration Authorization

Product Owner: 강민균
Date: 2026-09-12 KST
Status: ACTIVE

## Parent Frozen Review

Gate C1C Review:

GATE C1C ONE-WAY APP CHECK REGISTRATION REVIEW PASS

C1C REGISTRATION PLAN FROZEN

Parent commit:

f39312e9487a78bc9e785c6dd564a31731c585d2

## Product Owner Explicit One-Way Acceptance

I explicitly authorize the transition:

App Check Enterprise config
siteKey ABSENT
->
siteKey = exact independently verified C1B Enterprise Key ID

I acknowledge:

EXACT ABSENCE ROLLBACK IS NOT GUARANTEED.

The documented RecaptchaEnterpriseConfig API does not provide a
DELETE operation.

If registration succeeds but a later stage cannot proceed, the approved
response is OPERATIONAL_SAFE_STOP, not speculative rollback.

## Purpose

Perform exactly one minimal Firebase App Check
RecaptchaEnterpriseConfig PATCH.

Only siteKey may be updated.

## Exact Target

Project ID:
actorlogy-pilot-kr-01

Project Number:
157749312265

Firebase Web App:
Actorlogy Pilot Web

App ID:
1:157749312265:web:4a1035e9f5fb5dda9c31d8

## Required Pre-State

Immediately before PATCH, independently verify:

recaptchaenterprise.googleapis.com = ENABLED

firebaseappcheck.googleapis.com = ENABLED

Enterprise key count = 1

Enterprise key =
same exact C1B frozen resource

Key display name =
Actorlogy Pilot Web App Check

Key type =
WEB / SCORE

Allowed domains exactly:

actorlogy-pilot-kr-01.web.app
actorlogy-pilot-kr-01.firebaseapp.com

allowAllDomains = false

allowAmpTraffic = false

App Check siteKey = ABSENT

tokenTtl = 3600s

riskAnalysis.minValidScore = 0.5

App Check enforcement = OFF

Unexpected IAM mutation = 0

If any invariant differs:
STOP / BLOCK.

## Exact Site-Key Source

Do not manually type, reconstruct or infer the site key.

Read the exact live C1B reCAPTCHA key resource immediately before PATCH.

For:

projects/actorlogy-pilot-kr-01/keys/{KEY_ID}

use exactly:

{KEY_ID}

as RecaptchaEnterpriseConfig.siteKey.

Do not use:

- full resource name
- known suffix only
- hash
- display name
- another project key

## Authorized Mutation

Exactly ONE PATCH request.

Resource:

projects/157749312265/apps/1:157749312265:web:4a1035e9f5fb5dda9c31d8/recaptchaEnterpriseConfig

Update mask:

siteKey

Only siteKey is authorized to change.

## Request Body

Semantic request:

{
  "name": "projects/157749312265/apps/1:157749312265:web:4a1035e9f5fb5dda9c31d8/recaptchaEnterpriseConfig",
  "siteKey": "<LIVE_C1B_KEY_ID>"
}

Do not include:

tokenTtl
riskAnalysis
enforcement
any additional field

## Authentication

Use an authorized Product Owner access token only in process memory.

Never output or persist:

access token
refresh token
Authorization header
OAuth authorization code
credential object

siteKey is a public client identifier but should not be repeated
unnecessarily in governance prose.

## Single-PATCH Rule

PATCH request count maximum:

1

No automatic retry.

No manual second PATCH under HUMAN-APPROVAL-051.

## Ambiguous Result Rule

Regardless of PATCH response outcome, independently GET the exact config.

If:

siteKey == exact approved live C1B Key ID

=> RECONCILED_SUCCESS

If:

siteKey remains absent

=> NO_REGISTRATION_CONFIRMED / BLOCKED

If:

siteKey is any unexpected value

=> CRITICAL_BLOCK

Do not issue a corrective PATCH under this authorization.

## Required Successful Post-State

App Check siteKey =
exact approved C1B Key ID

tokenTtl =
3600s

riskAnalysis.minValidScore =
0.5

Enterprise key count =
1

Enterprise key identity/spec =
unchanged

App Check enforcement =
OFF

IAM custom/user mutation =
0

.env.pilot =
UNCHANGED

Runtime =
UNCHANGED

Deploy =
0

## Enforcement Boundary

Registration is NOT enforcement.

No Firebase App Check service enforcement may be enabled.

## Local Client Boundary

Do not modify:

.env
.env.development
.env.production
.env.pilot
.env.example

Do not yet insert the site key into the Pilot application.

Client integration requires a separate later authorization after
independent C1C external-state audit.

## Key Safety

Once App Check config references this Enterprise key:

DO NOT DELETE THE REFERENCED KEY.

Key replacement, retirement, deletion or migration require separate review.

## Operational Safe Stop

If PATCH succeeds but subsequent work cannot continue:

- enforcement remains OFF
- .env.pilot remains unchanged
- no Hosting deployment
- no Functions deployment
- no Production Pilot
- retain dormant App Check metadata
- retain referenced Enterprise key
- do not issue speculative reset PATCH

This is:

OPERATIONAL_SAFE_STOP

It is not exact metadata rollback.

## Forbidden

Second PATCH
App Check enforcement
Enterprise key update/delete
IAM mutation
tokenVerifier binding
.env.pilot mutation
runtime modification
Functions source modification
Rules modification
dependency modification
Firestore/Auth mutation
Hosted E2E
Functions deployment
Hosting deployment
Production Pilot
Push
PR
Merge

## Successful Final Gate

PASS only if independent GET after the single PATCH proves:

siteKey exact
TTL 3600s
minValidScore 0.5
enforcement OFF
key unchanged
IAM unchanged
local/env unchanged

Expected:

GATE C1C APP CHECK REGISTRATION PASS

APP CHECK ENTERPRISE CONFIG REGISTERED

SITE KEY IDENTITY VERIFIED

TOKEN TTL PRESERVED AT 3600S

MIN VALID SCORE PRESERVED AT 0.5

APP CHECK ENFORCEMENT REMAINS OFF

ONE-WAY METADATA TRANSITION COMPLETED

ELIGIBLE FOR INDEPENDENT GATE C1C EXTERNAL STATE AUDIT

Still false:

APP CHECK ENFORCEMENT AUTHORIZATION
IAM CHANGE AUTHORIZATION
LOCAL PILOT SITE KEY INTEGRATION AUTHORIZATION
HOSTED E2E AUTHORIZATION
FUNCTIONS DEPLOYMENT AUTHORIZATION
HOSTING DEPLOYMENT AUTHORIZATION
PRODUCTION PILOT AUTHORIZATION