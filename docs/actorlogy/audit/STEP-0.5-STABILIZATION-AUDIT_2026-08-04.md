# Actorlogy Step 0.5 Stabilization Audit

**Date:** 2026-08-04  
**Branch:** `fix/pre-registry-stabilization`  
**Authorization:** `HUMAN-APPROVAL-002 v1.0.0`  
**Authorization Gate:** `STEP 0.5 AUTHORIZATION ACTIVE`  
**Final Gate:** `STEP 0.5 PASS`

## Scope and prohibitions

This local-only stabilization changed the minimum application, Firebase Functions, Firestore Rules, Storage Rules, scripts, and synthetic tests required by the active approval. It did not deploy, push, open a pull request, merge, migrate data, access production Firestore or Authentication, access real user data, mutate legacy records, or implement any Step 1+ registry, questionnaire, support, exposure, intervention, outcome, follow-up, composite, risk, prediction, or Actor PIN capability.

## Baseline preservation

- Authorization commit: `881e831 docs: activate step 0.5 stabilization authorization`
- Reviewed safe working-tree snapshot: `1eb0227 chore: snapshot pre-registry working tree`
- Snapshot exclusions: `.env*`, `auth_export*.json`, `dist/`, `functions/lib/`, `node_modules/`, coverage, debug logs, screenshots, emulator data, `.agents/`, and `agency-agents/`.
- Tracked secret-marker scan found no tracked private key, service-account, authentication export, emulator export, or real-user export selected for the snapshot.
- Existing tracked generated `functions/lib` files and the pre-existing `.env.example` modification remain intentionally outside Step 0.5 commits.

## Security disposition

- Actor session cache keys are centrally scoped by UID, production ID, legacy flow version, and date. Foreign-owner or malformed envelopes are rejected and removed.
- Logout, UID switch, project switch, server consent rejection, and observed consent invalidation clear only Actorlogy-owned session cache, volatile draft state, and the affected user's encrypted queue.
- `POST /me/daily-check` verifies authenticated approved Actor status, exact production membership, required service-consent document, version, acceptance time, and invalidation state before any check-in transaction or write.
- Consent errors use `CONSENT_REQUIRED`, `CONSENT_VERSION_MISMATCH`, and `CONSENT_INVALID`; the client redirects to `/me/consent`.
- Runtime logs no longer serialize profiles, Firebase error objects, email addresses, UIDs, membership arrays, consent documents, check-in answers, health records, tokens, request bodies, or demo passwords.
- Avatar objects and full user profiles are owner-readable only. Staff API responses omit persistent avatar URLs, and Staff actor detail uses a non-image placeholder.
- Scoped Staff avatar delivery is deferred until a server-mediated delivery contract can enforce membership without persistent token URLs.

## Governance and measurement-science disposition

`GOVERNANCE_FLAGS` is frozen in source and all legacy operational presentation flags are false. It cannot be enabled by URL, browser storage, or user settings.

Legacy fields and calculations remain stored and readable for compatibility; no existing record was deleted, converted, or recalculated. Their Step 0.5 status is:

- Legacy composite calculations: **ACTORLOGY HYPOTHESIS**
- Evidence status: **REQUIRES VALIDATION**
- Actor, Staff, Report, Export, ranking, risk-color, shooting-suitability, or prediction-like operational use: **NOT RECOMMENDED**

Actor Today and history, Staff dashboard and actor detail, Report, and Export now expose only neutral submission state, dates, legacy questionnaire version, direct legacy responses where authorized, and minimal non-identifying counts. Export uses an explicit allowlist: `projectLabel`, `reportingPeriod`, `submissionCount`, `responseCompletionCount`, and `generatedAt`.

## API contract disposition

`src/schema/apiContract.json` is retained for compatibility tests but is explicitly marked `LEGACY_NOT_RUNTIME_SOURCE_OF_TRUTH`. It does not describe the current `/me/daily-check` runtime contract. Replacement is deferred to Step 1–2; current runtime normalization and validation were not weakened.

## Firebase environment findings

| Item | Finding | Evidence |
|---|---|---|
| Alias | **POSSIBLE_RISK** | `.firebaserc` maps `default` and `production` to the same project ID and defines no distinct development alias. No alias was changed. |
| App Check client | **SAFE** | Client initializes App Check only when a site key is configured and attaches tokens to custom API requests. |
| App Check deployed runtime | **CANNOT_VERIFY** | The actual site key and deployed `REQUIRE_APP_CHECK` environment were not accessed. |
| Emulator isolation | **SAFE** | Client emulator connections require non-production mode plus `VITE_USE_EMULATOR=true`; validation used explicit loopback hosts and dedicated ports. |
| Production configuration | **CANNOT_VERIFY** | No deployment, production authentication, production Firestore, or production runtime configuration access was authorized or attempted. |

## Verification results

| Check | Result |
|---|---|
| Lint | PASS — `eslint .` |
| Unit | PASS — 21 files, 207 tests |
| Frontend build | PASS — TypeScript and Vite/PWA build |
| Functions build | PASS — TypeScript build |
| Firestore Rules | PASS — synthetic behavioral suite |
| Storage Rules | PASS — owner allow and cross-user, unauthenticated, unscoped Staff deny |
| Combined Rules | PASS — 55/55 |
| Local integration | PASS — consent gates, no-write rejection, valid submission, idempotent duplicate |
| Browser E2E | NOT RUN — not required after unit, build, Rules, and API integration coverage; no screenshots were generated |

The first integration invocation hit the Firebase Emulator's default 10-second function discovery timeout. The repository-defined 30-second discovery window was then used; the identical local synthetic integration passed. This was an emulator startup limit, not an application assertion failure.

## Deferred to Step 1+

- Canonical Master Registry
- Canonical Questionnaire
- Direct Support Request
- Production Exposure
- Intervention, Outcome, and Follow-up
- Canonical Trend Engine
- Legacy Migration
- Prediction
- Server-mediated scoped Avatar delivery
- Replacement runtime API contract and environment alias separation decision

## Recommended Step 1 order

1. Ratify the Canonical Master Registry and its version/precedence contract.
2. Define the Canonical Questionnaire contract and cross-layer field registry without migrating legacy records.
3. Replace the deprecated API reference with generated runtime request/response schemas and contract tests.
4. Design explicit migration and rollback plans, then obtain separate Product Owner authorization before any migration.
5. Address support, exposure, intervention/outcome/follow-up, canonical trend, and prediction only under their own approved governance and validation gates.
