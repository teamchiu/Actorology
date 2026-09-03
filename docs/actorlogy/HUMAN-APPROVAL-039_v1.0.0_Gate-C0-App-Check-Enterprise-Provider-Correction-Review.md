# HUMAN-APPROVAL-039 v1.0.0

## Actorlogy Gate C0
## App Check Enterprise Provider Correction Review

Product Owner: 강민균
Date: 2026-09-04 KST
Status: ACTIVE

## Parent Frozen Gate

Gate B Final Accepted and Frozen

Commit:
f27817a14bb21ffde4dd726ee3e2fc482bceb52f

## Purpose

Review and freeze the exact implementation plan for migrating
the Actorlogy Pilot Web build from reCAPTCHA v3 provider semantics
to reCAPTCHA Enterprise provider semantics.

This gate is REVIEW ONLY.

No runtime implementation is authorized by this approval.

## Current State

Firebase SDK:
12.11.0

Installed module verification:

ReCaptchaEnterpriseProvider available = true
getLimitedUseToken available = true

Current source:

src/firebase/config.ts

currently imports and initializes:

ReCaptchaV3Provider

Pilot target:

actorlogy-pilot-kr-01

Pilot Web App:

1:157749312265:web:4a1035e9f5fb5dda9c31d8

## Required Target Architecture

Pilot build:

import.meta.env.MODE === "pilot"

must select:

ReCaptchaEnterpriseProvider

Non-Pilot builds:

must preserve current ReCaptchaV3Provider behavior unless separately authorized.

The provider-selection logic is build configuration only.

It is NOT a security boundary.

Actual App Check verification/enforcement remains server/Firebase authority.

## Environment Contract

Continue using:

VITE_FIREBASE_APP_CHECK_SITE_KEY

Do not introduce a second key variable unless independent review proves it necessary.

For Pilot:

VITE_FIREBASE_APP_CHECK_SITE_KEY
will later contain the approved reCAPTCHA Enterprise score-based Web key.

Current Pilot value may remain empty until Gate C1.

## Required Runtime Invariants

The future implementation must preserve:

1. Firebase App initialization behavior.
2. Auth behavior.
3. Firestore behavior.
4. Storage behavior.
5. Emulator behavior.
6. App Check debug-token restrictions.
7. isTokenAutoRefreshEnabled = true.
8. getAppCheckToken() semantics.
9. getLimitedUseAppCheckToken() semantics.
10. apiClient X-Firebase-AppCheck behavior.
11. replay-protection candidate behavior.
12. no token persistence.
13. no automatic App Check enforcement.
14. no Firebase/Cloud deployment.

## Required Provider Matrix

Pilot mode + site key + non-emulator:
ReCaptchaEnterpriseProvider

Non-Pilot mode + site key + non-emulator:
ReCaptchaV3Provider

Any mode without site key:
No App Check initialization under current pre-enforcement behavior.

Emulator mode:
No production App Check provider initialization.

Pilot production build:
App Check debug token must not be enabled.

## Required Security Boundary

This review must explicitly confirm:

- MODE selection is not trusted authentication.
- Client provider selection is not authorization.
- Firebase App Check backend verification remains mandatory.
- Replay protection remains backend-controlled.
- App Check enforcement remains OFF until separately approved.
- canonical write authority remains unchanged.
- direct canonical read remains unchanged.
- production Pilot authority remains false.

## Enterprise Cloud Requirements For Future Gate C1

Review only; do not execute.

Future Enterprise key must be:

- reCAPTCHA Enterprise
- Web key
- score-based
- bound only to approved hosted domains

Do not place localhost on the production Enterprise key.

Local development shall use existing approved debug/emulator mechanisms,
not production-domain relaxation.

Future App Check registration must use the same Enterprise key.

TTL, risk threshold, domain list, key ownership,
API enablement and rollback policy require separate Gate C1 approval.

## Not Authorized

- src/** modification
- functions/src/** modification
- Rules modification
- package modification
- lockfile modification
- .env modification
- .env.pilot modification
- Firebase App Check API enablement
- reCAPTCHA Enterprise API enablement
- Enterprise key creation
- Firebase App Check registration
- App Check enforcement
- IAM changes
- Functions deployment
- Hosting deployment
- Firestore mutation
- Auth user creation
- Production Pilot activation

## Review Deliverables

Produce:

1. CURRENT_PROVIDER_INVENTORY.md
2. ENTERPRISE_PROVIDER_TARGET_DESIGN.md
3. PROVIDER_SELECTION_MATRIX.md
4. APP_CHECK_SECURITY_BOUNDARY.md
5. ENVIRONMENT_CONTRACT.md
6. TEST_ACCEPTANCE_PLAN.md
7. C1_EXTERNAL_CHANGE_PREREQUISITES.md
8. C0_LIMITATIONS.md
9. FINAL_REVIEW_EVIDENCE.md
10. machine-readable artifact JSON

## Required Final Decision

PASS only if the proposed implementation is precise,
isolated and testable.

Expected:

GATE C0 APP CHECK ENTERPRISE PROVIDER CORRECTION REVIEW PASS

TARGET DESIGN FROZEN

ELIGIBLE FOR GATE C0-IMPLEMENTATION AUTHORIZATION

Still false:

RUNTIME IMPLEMENTATION AUTHORIZATION
APP CHECK EXTERNAL CHANGE AUTHORIZATION
RECAPTCHA ENTERPRISE KEY CREATION AUTHORIZATION
IAM CHANGE AUTHORIZATION
HOSTED E2E AUTHORIZATION
FUNCTIONS DEPLOYMENT AUTHORIZATION
HOSTING DEPLOYMENT AUTHORIZATION
PRODUCTION PILOT AUTHORIZATION