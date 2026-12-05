# HUMAN-APPROVAL-045 v1.0.0

## Actorlogy Gate C1B
## reCAPTCHA Enterprise Key Preparation Authorization

Product Owner: 강민균
Date: 2026-09-07 KST
Status: ACTIVE

## Parent Frozen Gate

Gate C1 Review Correction:

GATE C1 EXTERNAL APP CHECK CHANGE REVIEW CORRECTION PASS

C1 EXTERNAL CHANGE PLAN FINAL ACCEPTED AND FROZEN

Parent commit:

6665605e1c3f33f2ffd64009b786ba05373ec4c5

## Purpose

Perform only the reversible preparation phase for Firebase App Check.

This Gate may enable the required APIs and create exactly one dedicated
reCAPTCHA Enterprise score-based Web key for the Actorlogy Pilot Web App.

Firebase App Check RecaptchaEnterpriseConfig MUST remain unconfigured.

## Exact Target

Project ID:
actorlogy-pilot-kr-01

Project Number:
157749312265

Firebase Web App:
Actorlogy Pilot Web

App ID:
1:157749312265:web:4a1035e9f5fb5dda9c31d8

Environment:
PILOT

## Authorized APIs

May enable only:

recaptchaenterprise.googleapis.com
firebaseappcheck.googleapis.com

No other service may be enabled.

If both are already enabled at Gate start, record and do not re-enable.

## Authorized Key Creation

Exactly one key.

Display name:

Actorlogy Pilot Web App Check

Platform:

WEB

Integration type:

SCORE

Allowed domains exactly:

actorlogy-pilot-kr-01.web.app
actorlogy-pilot-kr-01.firebaseapp.com

allowAllDomains:

FALSE

localhost:

ABSENT

Custom domains:

NONE

Challenge / checkbox / invisible / policy-based challenge:

NOT AUTHORIZED

AMP:

not required / default false

WAF:

NONE

Testing score/challenge:

NONE

## Firebase App Check Boundary

During C1B:

RecaptchaEnterpriseConfig siteKey MUST remain absent.

Do NOT PATCH:

projects/157749312265/apps/1:157749312265:web:4a1035e9f5fb5dda9c31d8/recaptchaEnterpriseConfig

Expected configuration state after C1B:

siteKey = ABSENT
tokenTtl = 3600s default
minValidScore = 0.5 default

App Check enforcement:

OFF / no records

## Local Boundary

Do not modify:

.env
.env.development
.env.production
.env.pilot
.env.example

Do not put the generated site key into the application yet.

Runtime remains unchanged.

## Authorized Verification

After creation:

- list reCAPTCHA keys
- exact key count
- describe exact newly-created key
- verify integrationType=SCORE
- verify allowedDomains exact set
- verify allowAllDomains=false
- verify no testing/challenge/WAF settings
- verify App Check config still unconfigured
- verify App Check enforcement still off
- inspect IAM policy for unexpected binding changes
- inspect available Google-managed identity evidence

## Failure Rollback Authorization

Only if the newly-created key fails C1B acceptance BEFORE any
App Check registration:

The exact key created by this Gate may be deleted.

Deletion is authorized only if ALL are true:

1. key resource ID was captured from this Gate's create response;
2. key did not exist before C1B;
3. App Check RecaptchaEnterpriseConfig siteKey remains absent;
4. no App Check resource references the key;
5. deletion target exact resource identity is verified immediately before delete.

No pre-existing key may be deleted.

After rollback:

- verify key inventory returns to pre-gate count
- disable only the two APIs if they were disabled at gate start
- verify exact pre-gate state restored

Deleted reCAPTCHA keys are not recoverable; therefore deletion is
permitted only under the narrow failure conditions above.

## Successful C1B State

On successful C1B:

- one exact Enterprise key exists
- both required APIs may remain ENABLED for C1C preparation
- App Check config remains UNCONFIGURED
- enforcement remains OFF
- IAM Product Owner bindings unchanged
- `.env.pilot` unchanged
- no deployment

Do NOT disable APIs after a successful Gate unless the independent
audit determines the approved C1B state was not reached.

## Residual Limitation

UNBOUND_SERVICE_ACCOUNT_SIDE_EFFECT = UNVERIFIED

Dedicated service-account inventory was previously unavailable.

Do not claim this limitation is resolved.

Project IAM policy and bound Google-managed identities must be compared
before/after as available evidence.

## Credential Safety

Never persist:

- access token
- refresh token
- authorization code
- credential object

Generated reCAPTCHA site key is a public identifier, but evidence should
prefer resource ID/hash/safe summary rather than unnecessary repetition.

## Forbidden

- App Check config PATCH
- App Check enforcement
- `.env.pilot` mutation
- Runtime source mutation
- functions/src mutation
- Rules mutation
- package/dependency mutation
- IAM binding mutation
- tokenVerifier role binding
- Firestore mutation
- Auth mutation
- Hosted E2E
- Functions deployment
- Hosting deployment
- Production Pilot
- Push
- PR
- Merge

## Final Gate

PASS only if exactly one compliant Enterprise key is created and
App Check configuration remains unconfigured.

Expected:

GATE C1B ENTERPRISE KEY PREPARATION PASS

ENTERPRISE KEY PREPARED AND VERIFIED

APP CHECK CONFIG REMAINS UNCONFIGURED

APP CHECK ENFORCEMENT REMAINS OFF

ELIGIBLE FOR INDEPENDENT GATE C1B EXTERNAL STATE AUDIT

Still false:

APP CHECK CONFIG UPDATE AUTHORIZATION
APP CHECK ENFORCEMENT AUTHORIZATION
IAM CHANGE AUTHORIZATION
LOCAL PILOT SITE KEY INTEGRATION AUTHORIZATION
HOSTED E2E AUTHORIZATION
FUNCTIONS DEPLOYMENT AUTHORIZATION
HOSTING DEPLOYMENT AUTHORIZATION
PRODUCTION PILOT AUTHORIZATION