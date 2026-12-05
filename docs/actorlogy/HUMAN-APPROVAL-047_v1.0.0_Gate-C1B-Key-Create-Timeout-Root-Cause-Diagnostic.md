# HUMAN-APPROVAL-047 v1.0.0

## Actorlogy Gate C1B
## reCAPTCHA Enterprise Key Create Timeout Root-Cause Diagnostic

Product Owner: 강민균
Date: 2026-09-07 KST
Status: ACTIVE

## Parent Failed Correction

Commit:

bbc9f21237cc4fee9c629fa5b9a86ccdd883a596

Result:

GATE C1B ASYNC CORRECTION RETRY BLOCKED / ROLLED BACK
ENTERPRISE KEY NOT CREATED
APIS RESTORED TO PRE-GATE DISABLED STATE

## Purpose

Determine why the approved reCAPTCHA Enterprise CreateKey command
failed to return before orchestration timeout.

THIS GATE IS READ-ONLY DIAGNOSTIC ONLY.

No API enablement and no key creation retry are authorized.

## Confirmed API Contract

Google reCAPTCHA Enterprise CreateKey is NOT a long-running operation.

REST:

POST /v1/projects/{project}/keys

Successful response:

newly created Key resource

Therefore the previous timeout must not be treated as a normal
CreateKey LRO.

## Exact Target

Project:
actorlogy-pilot-kr-01

Project Number:
157749312265

## Authorized Evidence Sources

Read only:

1. Google Cloud Admin Activity audit logs.
2. Existing local Google Cloud CLI logs.
3. Existing HAP-045/HAP-046 artifacts and execution evidence.
4. Current project/key/API state.
5. Official Google documentation.

## Audit Log Methods

Search at minimum:

google.cloud.recaptchaenterprise.v1.RecaptchaEnterpriseService.CreateKey

google.cloud.recaptchaenterprise.v1.RecaptchaEnterpriseService.DeleteKey

For both C1B attempts.

Do not persist Product Owner email if not necessary.

Never persist access tokens, refresh tokens, authorization codes,
request Authorization headers or credential objects.

## Required Classification

For each previous CreateKey attempt determine:

A. REQUEST_REACHED_SERVICE_SUCCESS
B. REQUEST_REACHED_SERVICE_ERROR
C. REQUEST_NOT_OBSERVED_IN_ADMIN_ACTIVITY
D. INCONCLUSIVE

Where available capture only privacy-safe:

- timestamp
- method
- status code
- sanitized status message
- resource/project identity
- request/result classification

## Contradiction Rule

If CreateKey reports success but:

current key count = 0

and no authorized DeleteKey exists,

declare CRITICAL CONTRADICTION and BLOCK.

Do not retry.

## Local CLI Diagnostic

Inspect the existing Cloud SDK command logs only.

Determine whether the prior process was:

- waiting on HTTP response;
- authentication/quota failure;
- DNS/TLS/network failure;
- subprocess/orchestration termination;
- CLI parsing/wrapper issue;
- unknown.

Do not copy raw HTTP authorization headers into repository evidence.

## Current External State

Read-only confirm:

recaptchaenterprise.googleapis.com = DISABLED
firebaseappcheck.googleapis.com = DISABLED
key count = 0
App Check siteKey = ABSENT
enforcement = OFF

No mutation to establish these facts.

## Future Retry Design Review

Only after root-cause evidence is collected, determine whether a later
Gate may replace gcloud key creation with direct REST:

POST
https://recaptchaenterprise.googleapis.com/v1/projects/actorlogy-pilot-kr-01/keys

Direct REST is REVIEW ONLY in HAP-047.

Do not execute POST.

## Forbidden

API enablement
CreateKey
DeleteKey
UpdateKey
App Check PATCH
IAM mutation
env mutation
runtime mutation
deploy
Hosted E2E
Push
PR
Merge

## Expected Final Result

One of:

ROOT CAUSE RESOLVED
ROOT CAUSE PARTIALLY RESOLVED
ROOT CAUSE UNRESOLVED
CRITICAL CONTRADICTION

Only ROOT CAUSE RESOLVED or sufficiently bounded PARTIALLY RESOLVED
may become eligible for a separately authorized direct-REST C1B retry.

No retry authorization is granted by HAP-047.