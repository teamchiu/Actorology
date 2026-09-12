# HUMAN-APPROVAL-050 v1.0.0

## Actorlogy Gate C1C
## One-Way Firebase App Check Registration Review

Product Owner: 강민균
Date: 2026-09-11 KST
Status: ACTIVE

## Parent Frozen Gate

Gate C1B Independent External State Audit:

GATE C1B INDEPENDENT EXTERNAL STATE AUDIT PASS

GATE C1B FINAL ACCEPTED AND FROZEN

Parent commit:

1034aaaa05baf56dd0a9a9549bd66ccbe973d750

## Purpose

Review and freeze the exact Firebase App Check
RecaptchaEnterpriseConfig registration change.

THIS GATE IS REVIEW ONLY.

No App Check PATCH or other Cloud mutation is authorized.

## Current Frozen External State

Project:
actorlogy-pilot-kr-01

Project Number:
157749312265

Firebase Web App:
Actorlogy Pilot Web

App ID:
1:157749312265:web:4a1035e9f5fb5dda9c31d8

Required APIs:
ENABLED

reCAPTCHA Enterprise keys:
exactly 1

Enterprise key:
Actorlogy Pilot Web App Check

Key type:
WEB / SCORE

Allowed domains exactly:

actorlogy-pilot-kr-01.web.app
actorlogy-pilot-kr-01.firebaseapp.com

App Check Enterprise config:

siteKey = ABSENT
tokenTtl = 3600s
riskAnalysis.minValidScore = 0.5

Enforcement:
OFF

## One-Way Metadata Constraint

Firebase App Check RecaptchaEnterpriseConfig provides documented:

- batchGet
- get
- patch

No documented DELETE operation exists.

Therefore the transition:

UNCONFIGURED
→
CONFIGURED siteKey

must be treated as a one-way metadata transition.

Do not claim exact restoration to an absent/unconfigured metadata state.

## Minimal Mutation Candidate

The preferred C1C mutation is:

PATCH only siteKey.

Do NOT explicitly patch:

tokenTtl
riskAnalysis.minValidScore

unless this Review finds an authoritative reason requiring it.

Reason:

Current values already resolve to approved defaults:

tokenTtl = 3600s

riskAnalysis.minValidScore = 0.5

Minimizing updateMask minimizes irreversible metadata surface.

## Exact Candidate Resource

projects/157749312265/apps/1:157749312265:web:4a1035e9f5fb5dda9c31d8/recaptchaEnterpriseConfig

Candidate HTTP method:

PATCH

Candidate API:

https://firebaseappcheck.googleapis.com/v1/{RESOURCE}?updateMask=siteKey

## Candidate Request Body

The body should contain only the required resource identity and
approved Enterprise site key required by the API contract.

Conceptually:

{
  "name": "<exact RecaptchaEnterpriseConfig resource>",
  "siteKey": "<exact approved reCAPTCHA Enterprise Key ID>"
}

The siteKey value must be derived from the live, independently verified
C1B key.

Do not manually retype or guess the key ID from a suffix.

Google Cloud defines the reCAPTCHA Key ID as the site key.

## Site-Key Handling

The exact siteKey is a public client identifier, not a secret credential.

Nevertheless:

- do not unnecessarily repeat it in governance prose
- prefer hash/suffix in evidence
- obtain the exact value from live Cloud read-back for future mutation
- never confuse it with a secret key
- never use a key from another project

## Expected Post-PATCH State

After future separately authorized C1C execution:

siteKey =
exact approved C1B key ID

tokenTtl =
3600s

riskAnalysis.minValidScore =
0.5

Enforcement =
OFF

Enterprise key count =
1

Enterprise key spec =
unchanged

IAM =
unchanged

.env.pilot =
still unchanged

Runtime =
unchanged

Deploy =
0

## Critical Ordering

C1C registration must NOT also perform local client integration.

Required order:

1. App Check config PATCH
2. immediate PATCH response inspection
3. independent GET read-back
4. key/config cross-identity verification
5. enforcement OFF verification
6. IAM/non-mutation verification
7. independent C1C external-state audit
8. only after that, separate local `.env.pilot` integration authorization

Do not combine App Check registration and client-site-key integration.

## Enforcement Boundary

Registration is not enforcement.

Enforcement must remain OFF.

Firebase guidance requires distributing an App Check-enabled client,
observing request metrics, and evaluating impact before enforcement.

No Firestore/Auth/Storage/other service enforcement changes are part
of C1C.

## Operational Safe Stop

After siteKey registration, exact metadata absence rollback is not
guaranteed.

If any later stage must stop:

- keep App Check enforcement OFF
- do not modify `.env.pilot`
- do not deploy Hosting
- do not deploy Functions
- do not activate Production Pilot
- retain the registered metadata/key unless a separately reviewed,
  supported correction is authorized

Do not call this an exact rollback.

Call it:

OPERATIONAL_SAFE_STOP

## Key Deletion Boundary

Once App Check RecaptchaEnterpriseConfig references the Enterprise key:

DO NOT DELETE THE REFERENCED KEY.

Any future key replacement or retirement requires separate review.

## Required Review Questions

1. Is updateMask=siteKey sufficient and correct?
2. Is the request body with name + siteKey sufficient?
3. Is Key ID exactly the App Check siteKey value?
4. Does PATCH preserve tokenTtl=3600s when tokenTtl is not in updateMask?
5. Does PATCH preserve minValidScore=0.5 when riskAnalysis is not in updateMask?
6. Does PATCH itself leave service enforcement OFF?
7. What exact permissions are required?
8. What exact post-PATCH GET proves success?
9. What constitutes a contradictory/ambiguous PATCH result?
10. What is the safest operational stop if registration succeeds but later integration fails?

## Ambiguous PATCH Rule

Future C1C execution must allow exactly one PATCH request.

If PATCH response times out or is ambiguous:

DO NOT PATCH AGAIN.

Immediately GET the exact RecaptchaEnterpriseConfig.

Classify:

siteKey exact approved value
=> RECONCILED_SUCCESS

siteKey absent
=> BLOCKED / NO REGISTRATION CONFIRMED

siteKey unexpected value
=> CRITICAL_BLOCK

Never issue a blind second PATCH.

## Not Authorized

App Check PATCH
App Check enforcement
Enterprise key mutation
IAM mutation
.env.pilot mutation
runtime modification
functions modification
Rules modification
dependency modification
Hosted E2E
Functions deployment
Hosting deployment
Production Pilot
Push
PR
Merge

## Required Deliverables

1. CURRENT_C1C_PRE_STATE.md
2. PATCH_API_CONTRACT.md
3. SITE_KEY_IDENTITY_DECISION.md
4. MINIMAL_UPDATE_MASK_DECISION.md
5. PATCH_REQUEST_SPEC.md
6. POST_PATCH_ACCEPTANCE_SPEC.md
7. AMBIGUOUS_PATCH_RECONCILIATION.md
8. ENFORCEMENT_BOUNDARY.md
9. ONE_WAY_METADATA_RISK_ACCEPTANCE.md
10. OPERATIONAL_SAFE_STOP.md
11. C1C_PERMISSION_REVIEW.md
12. C1C_LIMITATIONS.md
13. FINAL_C1C_REVIEW_EVIDENCE.md
14. machine-readable artifact JSON

## Final Gate

PASS only if the exact one-way registration operation is deterministic,
minimal and independently verifiable.

Expected:

GATE C1C ONE-WAY APP CHECK REGISTRATION REVIEW PASS

C1C REGISTRATION PLAN FROZEN

MINIMAL UPDATE MASK = siteKey

ONE-WAY METADATA CONSTRAINT ACKNOWLEDGED

ELIGIBLE FOR GATE C1C REGISTRATION AUTHORIZATION

Still false:

APP CHECK CONFIG UPDATE AUTHORIZATION
APP CHECK ENFORCEMENT AUTHORIZATION
IAM CHANGE AUTHORIZATION
LOCAL PILOT SITE KEY INTEGRATION AUTHORIZATION
HOSTED E2E AUTHORIZATION
FUNCTIONS DEPLOYMENT AUTHORIZATION
HOSTING DEPLOYMENT AUTHORIZATION
PRODUCTION PILOT AUTHORIZATION