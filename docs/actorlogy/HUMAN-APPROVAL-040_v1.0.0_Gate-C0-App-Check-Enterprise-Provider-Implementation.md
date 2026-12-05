# HUMAN-APPROVAL-040 v1.0.0

## Actorlogy Gate C0
## App Check Enterprise Provider Implementation Authorization

Product Owner: 강민균
Date: 2026-09-04 KST
Status: ACTIVE

## Parent Frozen Review

Gate C0 Review:

GATE C0 APP CHECK ENTERPRISE PROVIDER CORRECTION REVIEW PASS

TARGET DESIGN FROZEN

Parent commit:

f7ff05090d3c0cc4763c61cb373234fc5d2b1b5c

## Purpose

Implement and locally validate the frozen Gate C0 provider-selection design.

This authorization permits only the minimum runtime/test changes
required to make Pilot mode use reCAPTCHA Enterprise while preserving
existing non-Pilot reCAPTCHA v3 behavior.

## Authorized Runtime Behavior

Pilot mode:

import.meta.env.MODE === "pilot"

with:

site key present
useEmulator === false

must initialize App Check using:

ReCaptchaEnterpriseProvider

Non-Pilot mode under the existing App Check initialization conditions
must continue to use:

ReCaptchaV3Provider

## Environment Contract

Continue using exactly:

VITE_FIREBASE_APP_CHECK_SITE_KEY

Do not add a second Enterprise-specific environment variable.

Do not modify:

.env
.env.development
.env.production
.env.pilot
.env.example

The Pilot site key remains empty until separately authorized Gate C1.

## Required Runtime Invariants

Preserve:

1. Firebase initialization.
2. Auth initialization.
3. Firestore initialization.
4. Storage initialization.
5. Emulator behavior.
6. Debug-token restrictions.
7. isTokenAutoRefreshEnabled = true.
8. getAppCheckToken() semantics.
9. getLimitedUseAppCheckToken() semantics.
10. X-Firebase-AppCheck header behavior.
11. local replay-test gate.
12. no App Check token persistence.
13. no enforcement activation.
14. no canonical-write authority change.
15. no direct canonical-read authority change.
16. no Production Pilot authority change.

## Provider Matrix

A.
MODE=pilot
site key present
non-emulator
=> ReCaptchaEnterpriseProvider

B.
MODE!=pilot
site key present
non-emulator
=> ReCaptchaV3Provider

C.
site key absent
=> App Check not initialized

D.
emulator
=> production App Check provider not initialized

E.
Pilot production build
=> debug token not enabled

## Implementation Principle

Use the smallest maintainable implementation.

A small production helper may be extracted only if it improves
deterministic testing and is used by real runtime code.

Do not create test-only runtime switches.

Do not treat MODE/provider selection as a security boundary.

## Authorized Files

Runtime:

- src/firebase/config.ts

Optional production helper only if justified:

- src/firebase/appCheckProvider.ts

Tests:

- new focused Gate C0 App Check provider tests
- minimum required updates to existing App Check-specific tests only

Governance/evidence:

- docs/actorlogy/firebase-pilot-gate-c0-implementation/**
- artifacts/firebase-pilot-gate-c0-implementation/**
- scripts/firebase-pilot-gate-c0-implementation-*.mjs
- docs/actorlogy/spec-manifest.json
- AGENTS.override.md
- docs/actorlogy/CODEX_HANDOFF.md
- HUMAN-APPROVAL-040

## Forbidden Changes

- functions/src/**
- firestore.rules
- storage.rules
- firebase.json
- .firebaserc
- package.json
- package-lock.json
- functions/package.json
- functions/package-lock.json
- environment files
- Firebase Cloud configuration
- IAM
- App Check registration
- Enterprise key creation
- Functions deployment
- Hosting deployment
- Firestore data
- Auth users

## Required Testing

At minimum prove:

1. Pilot mode selects Enterprise.
2. Non-Pilot mode selects v3.
3. Missing site key prevents App Check initialization.
4. Emulator prevents production provider initialization.
5. Pilot production build does not enable debug token.
6. getAppCheckToken behavior unchanged.
7. getLimitedUseAppCheckToken behavior unchanged.
8. apiClient App Check header behavior unchanged.
9. replay candidate behavior unchanged.
10. all previous security/regression tests remain green.

## Final Gate

PASS only if implementation is exact and isolated.

Expected:

GATE C0 APP CHECK ENTERPRISE PROVIDER IMPLEMENTATION PASS

ENTERPRISE PROVIDER LOCAL IMPLEMENTATION ACCEPTED

ELIGIBLE FOR INDEPENDENT GATE C0 IMPLEMENTATION AUDIT

Still false:

APP CHECK EXTERNAL CHANGE AUTHORIZATION
RECAPTCHA ENTERPRISE KEY CREATION AUTHORIZATION
IAM CHANGE AUTHORIZATION
HOSTED E2E AUTHORIZATION
FUNCTIONS DEPLOYMENT AUTHORIZATION
HOSTING DEPLOYMENT AUTHORIZATION
PRODUCTION PILOT AUTHORIZATION