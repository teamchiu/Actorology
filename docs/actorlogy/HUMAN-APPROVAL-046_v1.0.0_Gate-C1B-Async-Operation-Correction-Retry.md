# HUMAN-APPROVAL-046 v1.0.0

## Actorlogy Gate C1B
## Async Operation Correction Retry Authorization

Product Owner: 강민균
Date: 2026-09-07 KST
Status: ACTIVE

## Parent Failed Attempt

Commit:

3831c20ca4e78c6ce72bc6badc774edbb264719f

Previous result:

GATE C1B ENTERPRISE KEY PREPARATION BLOCKED / ROLLED BACK

ENTERPRISE KEY NOT CREATED

APIS RESTORED TO PRE-GATE DISABLED STATE

## Frozen Parent Design

Gate C1 Review Correction:

6665605e1c3f33f2ffd64009b786ba05373ec4c5

C1 external change plan remains frozen.

## Purpose

Authorize one new C1B execution attempt using an explicit
Service Usage long-running-operation protocol.

The previous failure was an execution timeout while waiting for
API enablement, not an accepted Cloud state transition failure.

This authorization does not expand the approved C1B functional scope.

## Exact Target

Project ID:
actorlogy-pilot-kr-01

Project Number:
157749312265

Firebase Web App:
Actorlogy Pilot Web

App ID:
1:157749312265:web:4a1035e9f5fb5dda9c31d8

## Required Starting State

Before any mutation:

recaptchaenterprise.googleapis.com = DISABLED

firebaseappcheck.googleapis.com = DISABLED

reCAPTCHA Enterprise key count = 0

App Check Enterprise siteKey = ABSENT

App Check enforcement = OFF / no service records

IAM Product Owner bindings = unchanged

If the starting state differs:

STOP / BLOCK.

## Prior Operation Reconciliation

Inspect HAP-045 evidence for any captured Service Usage operation name.

If an exact prior operation name exists:

read it using operations.get / operations describe.

Do not cancel/delete it merely for cleanup.

Record its final state.

If no operation identifier was captured:

record PRIOR_OPERATION_ID = NOT_CAPTURED.

The completed rollback and current DISABLED service read-back remain
the accepted external pre-state evidence.

Do not invent an operation identifier.

## Corrected API Enablement Protocol

Do not use a single blocking:

gcloud services enable ...

process as the authority.

Use Service Usage REST:

POST
https://serviceusage.googleapis.com/v1/projects/actorlogy-pilot-kr-01/services/{SERVICE}:enable

This must return a Service Usage long-running operation resource.

Capture:

operations/{OPERATION_ID}

Do not persist authentication tokens.

Operation names are governance evidence.

For each API:

1. submit one enable request;
2. capture exact operation name;
3. exit the mutation request immediately;
4. inspect the operation with independent short read-only calls;
5. do not sleep/wait inside a single long-running shell process;
6. continue read-only operation checks until:
   - done=true, or
   - explicit operation error, or
   - safe orchestration becomes impossible.

After done=true:

read exact Service Usage state.

Required:

ENABLED

Only then proceed to the next API.

## API Sequence

First:

recaptchaenterprise.googleapis.com

Then:

firebaseappcheck.googleapis.com

Do not submit the second enable request until the first API is
confirmed ENABLED.

No batch enable.

No unrelated API enablement.

## Authentication Safety

REST authentication token may exist only in process memory.

Never output or persist:

access token
refresh token
authorization code
credential object

Use exact project resource path.

Do not depend on repository Firebase default project.

## Enterprise Key Creation

After BOTH required APIs are independently confirmed ENABLED:

pre-create key inventory must equal 0.

Then exactly ONE create attempt is authorized.

Display name:

Actorlogy Pilot Web App Check

Platform:

WEB

Integration:

SCORE

Allowed domains exactly:

actorlogy-pilot-kr-01.web.app
actorlogy-pilot-kr-01.firebaseapp.com

allowAllDomains = FALSE

localhost = ABSENT

custom domain = NONE

challenge / checkbox / invisible / testing / WAF = NONE

## Ambiguous Key Create Result

If the key-create command itself times out or returns an ambiguous result:

DO NOT RE-RUN CREATE.

Immediately perform read-only key inventory.

Classify:

A. count=1 and exact key matches approved specification
   => treat create as reconciled SUCCESS and continue read-back.

B. count=0
   => create result unresolved/failed.
      BLOCK this Gate.
      Do not retry create under HAP-046.

C. count>1 or unexpected key
   => BLOCK and perform only separately authorized safe rollback.

Never create a second key to "fix" an ambiguous first attempt.

## App Check Boundary

Throughout HAP-046:

RecaptchaEnterpriseConfig must remain UNCONFIGURED.

siteKey = ABSENT

No PATCH.

tokenTtl default = 3600s

minValidScore default = 0.5

Enforcement remains OFF.

## Local Boundary

Do not modify:

.env
.env.development
.env.production
.env.pilot
.env.example

Do not insert generated site key.

## Failure Rollback

If no valid key exists and APIs were enabled by HAP-046:

restore both APIs to DISABLED using the same
operation-ID/read-back protocol.

If a newly-created noncompliant key exists:

delete only if the exact HAP-046 key can be proven to be:
- newly created in this Gate
- unreferenced by App Check
- the exact rollback target

Then verify key count returns to 0.

No pre-existing resource deletion.

## Successful State

Successful C1B correction result:

recaptchaenterprise.googleapis.com = ENABLED

firebaseappcheck.googleapis.com = ENABLED

Enterprise key count = 1

Enterprise key specification = exact approved C1B specification

App Check siteKey = ABSENT

App Check enforcement = OFF

IAM Product Owner mutation = 0

Runtime/env mutation = 0

Deploy = 0

## Existing Residual Limitation

UNBOUND_SERVICE_ACCOUNT_SIDE_EFFECT = UNVERIFIED

Do not hide or upgrade this to verified.

## Forbidden

App Check config PATCH
App Check enforcement
IAM binding mutation
tokenVerifier binding
.env.pilot mutation
runtime mutation
rules mutation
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

PASS only if the corrected long-running-operation protocol reaches the
approved C1B success state.

Expected:

GATE C1B ASYNC CORRECTION RETRY PASS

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