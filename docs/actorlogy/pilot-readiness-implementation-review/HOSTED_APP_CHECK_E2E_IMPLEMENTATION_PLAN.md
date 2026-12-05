# Hosted App Check E2E Implementation Plan

> Status: PILOT_READINESS_IMPLEMENTATION_AUTHORIZATION_REVIEW · APRIR-0.1-DRAFT · REVIEW ONLY
>
> PILOT READINESS IMPLEMENTATION AUTHORIZATION = NOT ACTIVE
> PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
> PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
> DEPLOYMENT AUTHORIZATION = NOT ACTIVE
> MIGRATION AUTHORIZATION = NOT ACTIVE
> CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE

- Tooling: Playwright msedge against dedicated hosted Web/PWA and synthetic Firebase Auth identity
- Candidate files: playwright.pilot-hosted.config.ts, tests/e2e/pilot-app-check-hosted.spec.ts, tests/e2e/support/pilotSyntheticFixture.ts
- Execution: **NOT_RUN_REVIEW_ONLY_NO_FIREBASE_ACCESS**

## Required Environment

- PILOT_BASE_URL
- PRODUCT_OWNER_CONFIGURED_FIREBASE_WEB_VALUES
- SYNTHETIC_TEST_IDENTITY_PROVISIONED_BY_AUTHORIZED_OPERATOR

## Cases

| id | name | token | request | expected |
| --- | --- | --- | --- | --- |
| HOSTED-01 | valid token | standard getToken | authenticated synthetic GET/POST control request | accepted only for registered app/project |
| HOSTED-02 | missing token | header omitted | POST /api/me/daily-check | 401 and zero write |
| HOSTED-03 | invalid token | synthetic invalid literal | POST /api/me/daily-check | 401 and zero write |
| HOSTED-04 | valid limited-use token | getLimitedUseToken immediately before request | POST /api/me/daily-check | first consume passes App Check then business controls decide |
| HOSTED-05 | consumed replay | same HOSTED-04 token reused | byte-identical retry | 401 APP_CHECK_REPLAY_REJECT and zero second write |
| HOSTED-06 | fresh-token idempotent retry | new getLimitedUseToken | same idempotency key and same immutable payload | SAME_LOGICAL_SUBMISSION; mutated variant returns IDEMPOTENCY_CONFLICT |

## Cleanup

Authorized operator removes only synthetic records and identity using run-scoped IDs; audit receipts remain by policy
