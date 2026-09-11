# HUMAN-APPROVAL-049 v1.0.0

## Actorlogy Gate C1B
## Independent External State Audit

Product Owner: 강민균
Date: 2026-09-11 KST
Status: ACTIVE

## Audit Target

C1B Direct REST implementation commit:

e09f1ff196d241cdf42b871b0a342afb242ea542

Claimed result:

GATE C1B DIRECT REST RETRY PASS
GATE C1B ENTERPRISE KEY PREPARATION PASS
ENTERPRISE KEY PREPARED AND VERIFIED
APP CHECK CONFIG REMAINS UNCONFIGURED
APP CHECK ENFORCEMENT REMAINS OFF

## Purpose

Independently verify the actual Google Cloud / Firebase external state
created by C1B.

THIS GATE IS READ-ONLY AUDIT ONLY.

No correction or mutation is authorized.

## Exact Target

Project:
actorlogy-pilot-kr-01

Project Number:
157749312265

Firebase Web App:
Actorlogy Pilot Web

App ID:
1:157749312265:web:4a1035e9f5fb5dda9c31d8

## Required External State

recaptchaenterprise.googleapis.com:
ENABLED

firebaseappcheck.googleapis.com:
ENABLED

reCAPTCHA Enterprise key count:
EXACTLY 1

Key display name:
Actorlogy Pilot Web App Check

Platform:
WEB

Integration:
SCORE

allowAllDomains:
FALSE

allowAmpTraffic:
FALSE

Allowed domains exactly:

actorlogy-pilot-kr-01.web.app
actorlogy-pilot-kr-01.firebaseapp.com

localhost:
ABSENT

testingOptions:
ABSENT

WAF:
ABSENT

challenge configuration:
ABSENT for SCORE

## App Check Boundary

RecaptchaEnterpriseConfig:

siteKey:
ABSENT

tokenTtl:
3600s

riskAnalysis.minValidScore:
0.5

No configuration PATCH has been authorized.

## Enforcement Boundary

Firebase App Check service enforcement:
OFF / no enforcement records

## IAM Boundary

Product Owner IAM mutation:
0

Unexpected user-managed/custom IAM binding:
0

Bound Google-managed identity state must be compared against frozen evidence.

UNBOUND_SERVICE_ACCOUNT_SIDE_EFFECT remains UNVERIFIED unless independently provable.

## Local Boundary

No committed functional changes to:

src/**
functions/src/**
tests/**
Rules
Firebase config
packages
.env*

.env.pilot remains unchanged.

## Admin Activity

Re-query CreateKey Admin Activity.

If the expected successful event is visible:
record it as supporting audit evidence.

If the event remains temporarily unavailable but exact Cloud LIST/GET
continues to prove the key exists and matches specification:

record LOG_VISIBILITY_DELAY.

Do not fail solely because of delayed audit-log visibility unless
resource state or other evidence contradicts the expected result.

## Forbidden

API enable/disable
CreateKey
DeleteKey
UpdateKey
App Check PATCH
App Check enforcement
IAM mutation
env mutation
runtime mutation
Hosted E2E
Functions deployment
Hosting deployment
Production Pilot
Push
PR
Merge

## Final Acceptance

PASS only if independent Cloud read-back confirms the frozen C1B state.

Expected:

GATE C1B INDEPENDENT EXTERNAL STATE AUDIT PASS

GATE C1B FINAL ACCEPTED AND FROZEN

ENTERPRISE KEY EXTERNAL STATE VERIFIED

APP CHECK CONFIG STILL UNCONFIGURED

APP CHECK ENFORCEMENT STILL OFF

ELIGIBLE FOR GATE C1C ONE-WAY APP CHECK REGISTRATION REVIEW

Still false:

APP CHECK CONFIG UPDATE AUTHORIZATION
APP CHECK ENFORCEMENT AUTHORIZATION
IAM CHANGE AUTHORIZATION
LOCAL PILOT SITE KEY INTEGRATION AUTHORIZATION
HOSTED E2E AUTHORIZATION
FUNCTIONS DEPLOYMENT AUTHORIZATION
HOSTING DEPLOYMENT AUTHORIZATION
PRODUCTION PILOT AUTHORIZATION