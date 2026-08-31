# Hosted App Check E2E Harness

Current result: `NOT_RUN_EXTERNAL_AUTHORIZATION_REQUIRED`.

The guarded contract declares exactly:

1. HOSTED-01 valid token
2. HOSTED-02 missing token
3. HOSTED-03 invalid token
4. HOSTED-04 valid limited-use token
5. HOSTED-05 consumed replay
6. HOSTED-06 fresh-token idempotent retry

Files: `playwright.pilot-hosted.config.ts`, `tests/e2e/pilot-app-check-hosted.spec.ts`, and `tests/e2e/support/pilotSyntheticFixture.ts`.

Absent separate authorization, HTTPS base URL and authorized synthetic identity, the harness is not runnable. The local Vitest contract test confirms the six cases without network execution.
