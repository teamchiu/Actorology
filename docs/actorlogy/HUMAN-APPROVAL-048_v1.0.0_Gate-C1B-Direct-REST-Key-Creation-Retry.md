# HUMAN-APPROVAL-048 v1.0.0

## Actorlogy Gate C1B
## Direct REST reCAPTCHA Enterprise Key Creation Retry Authorization

Product Owner: 강민균
Date: 2026-09-11 KST
Status: ACTIVE

## Parent Diagnostic

Commit:

92cd7bf64512b7e5d440642ae7001297d3170c2e

Diagnostic result:

ROOT_CAUSE_STATUS = PARTIALLY_RESOLVED

DIRECT_REST_RETRY_DESIGN_SAFE = YES

ELIGIBLE_FOR_NEW_C1B_RETRY_AUTHORIZATION = YES

## Prior Failed Attempts

HAP-045:
No CreateKey path reached.

HAP-046:
gcloud CreateKey invocation ended in LOCAL_ORCHESTRATION_TIMEOUT.

Admin Activity CreateKey events:
0

Admin Activity DeleteKey events:
0

Current key count:
0

No critical contradiction exists.

## Purpose

Authorize exactly ONE new C1B key creation attempt using the official
reCAPTCHA Enterprise REST CreateKey method instead of the blocking
gcloud recaptcha keys create wrapper.

This authorization does not expand the frozen C1 key specification.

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

Before mutation:

recaptchaenterprise.googleapis.com = DISABLED

firebaseappcheck.googleapis.com = DISABLED

reCAPTCHA Enterprise key count = 0

App Check Enterprise siteKey = ABSENT

App Check enforcement/service records = 0 / OFF

IAM Product Owner binding = unchanged

If any condition differs:
STOP / BLOCK.

## API Enablement Authorization

Enable exactly:

1. recaptchaenterprise.googleapis.com
2. firebaseappcheck.googleapis.com

Use the previously accepted Service Usage REST LRO protocol.

Each enable request:

- submitted once
- exact operation name captured
- independently polled/read
- service state read back

Both must equal ENABLED before CreateKey.

No unrelated APIs may be enabled.

## Direct REST Create Authorization

Exactly one HTTP POST is authorized:

POST

https://recaptchaenterprise.googleapis.com/v1/projects/actorlogy-pilot-kr-01/keys

Request semantics:

displayName:
Actorlogy Pilot Web App Check

webSettings.allowedDomains exactly:

actorlogy-pilot-kr-01.web.app
actorlogy-pilot-kr-01.firebaseapp.com

webSettings.allowAllDomains:
false

webSettings.allowAmpTraffic:
false

webSettings.integrationType:
SCORE

Do not include:

challengeSecurityPreference
challengeSettings
testingOptions
wafSettings
localhost
custom domains
allow-all-domains behavior

## Authentication

Use Product Owner gcloud access token only in process memory.

Never persist or print:

- access token
- refresh token
- authorization code
- Authorization header
- credential object

The request JSON is not secret.

## Direct REST Timeout Boundary

Use a finite HTTP client timeout.

Recommended initial client timeout:

30 seconds

A client timeout does NOT prove CreateKey failure.

If the POST returns successfully:

capture the returned Key resource.

If the POST times out or returns an ambiguous transport result:

DO NOT POST AGAIN.

Immediately reconcile through read-only key inventory.

## Mandatory Create Reconciliation

After the single POST, always list keys independently.

Classification:

A.

key count = 1
and exact approved specification matches

=> SUCCESS

This applies even if the original POST response was lost or timed out.

B.

key count = 0

=> BLOCKED_NO_KEY_CREATED

Do not retry under HAP-048.

C.

key count > 1

=> CRITICAL_UNEXPECTED_KEY_STATE

Do not create/delete speculatively.

D.

key count = 1 but key does not match approved specification

=> BLOCKED_NONCOMPLIANT_KEY

Evaluate only the exact HAP-048 failure rollback.

## Key Acceptance

The one resulting key must satisfy:

displayName =
Actorlogy Pilot Web App Check

platform =
WEB

integrationType =
SCORE

allowAllDomains =
false

allowAmpTraffic =
false

allowedDomains set exactly equals:

actorlogy-pilot-kr-01.web.app
actorlogy-pilot-kr-01.firebaseapp.com

challenge settings =
ABSENT

testing options =
ABSENT

WAF settings =
ABSENT

localhost =
ABSENT

custom domains =
ABSENT

## App Check Boundary

C1B remains KEY PREPARATION ONLY.

Do not PATCH:

projects/157749312265/apps/1:157749312265:web:4a1035e9f5fb5dda9c31d8/recaptchaEnterpriseConfig

Required after successful key creation:

siteKey = ABSENT

tokenTtl = 3600s default

minValidScore = 0.5 default

enforcement = OFF

## Local Boundary

Do not modify:

.env
.env.development
.env.production
.env.pilot
.env.example

Generated public site key must NOT yet be added to the application.

## Failure Rollback

If key count remains 0:

disable only the two APIs enabled by HAP-048 using the accepted
Service Usage LRO protocol.

Final state:
DISABLED / DISABLED

If one newly-created noncompliant key exists:

DeleteKey is authorized only if:

- exact key provenance proves HAP-048 created it;
- pre-state key count was 0;
- App Check siteKey remains absent;
- no App Check resource references the key;
- exact deletion target is independently verified.

After delete:
key count must return to 0.

Then restore both APIs to DISABLED.

No second key creation attempt is authorized.

## Successful Frozen C1B State

If successful:

recaptchaenterprise.googleapis.com = ENABLED

firebaseappcheck.googleapis.com = ENABLED

reCAPTCHA Enterprise key count = 1

approved key specification = exact match

App Check Enterprise siteKey = ABSENT

App Check enforcement = OFF

IAM Product Owner mutation = 0

.env.pilot mutation = 0

Runtime mutation = 0

Deploy = 0

Leave the successful APIs/key in place for independent C1B audit.

## Residual Limitation

UNBOUND_SERVICE_ACCOUNT_SIDE_EFFECT = UNVERIFIED

Do not upgrade this status without independent evidence.

## Forbidden

Second CreateKey POST
App Check config PATCH
App Check enforcement
IAM mutation
tokenVerifier binding
.env.pilot mutation
runtime/functions/rules mutation
dependency mutation
Firestore/Auth mutation
Hosted E2E
Functions deployment
Hosting deployment
Production Pilot
Push
PR
Merge

## Final Gate

PASS only if:

- both APIs are ENABLED
- exactly one approved Enterprise key exists
- exact key specification matches
- App Check siteKey remains absent
- enforcement remains OFF
- IAM Product Owner mutation = 0
- runtime/env mutation = 0

Expected:

GATE C1B DIRECT REST RETRY PASS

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