# Browser E2E Implementation Plan

> REVIEW ONLY
> IMPLEMENTATION NOT AUTHORIZED
> PRODUCTION WRITE NOT AUTHORIZED
> PRODUCTION PILOT NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> APP CHECK CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

- Tooling: @playwright/test 1.61.1 already installed; no current Playwright config or hardening spec
- Candidate files: playwright.preprod.config.ts, tests/e2e/preproduction-hardening.spec.ts
- Execution: NOT_RUN_REVIEW_ONLY

## Scenarios

- Actor login
- consent
- Daily Check Legacy success
- valid App Check
- App Check rejected
- session expiry
- gate OFF
- wrong project
- network retry
- Legacy unaffected
