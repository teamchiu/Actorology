# Current App Check Review

> DESIGN REVIEW ONLY
> PRODUCTION WRITE NOT AUTHORIZED
> PILOT NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> APP CHECK CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

Status: **DESIGN REVIEW ONLY**. No implementation or execution authority is granted.

Overall status: **PARTIAL**. Production Pilot blocker: **true**.

| filePath | symbol | environmentCondition | enforcementMode | emulatorBehavior | productionBehavior | failureBehavior | fallbackBehavior | testCoverage | classification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| src/firebase/config.ts | initializeAppCheck / VITE_FIREBASE_APP_CHECK_SITE_KEY | Browser, site key present, and not VITE_USE_EMULATOR | PARTIAL_CLIENT_TOKEN_ACQUISITION | Client initialization skipped when explicit emulator mode is active | Initializes reCAPTCHA v3 only when the build contains a site key | Token acquisition failure returns null | API request continues without App Check header | Static source assertions only | PARTIAL |
| src/api/apiClient.ts | getAppCheckToken / X-Firebase-AppCheck | Every custom API request | OPTIONAL_HEADER | No header when App Check is not initialized | Header attached only when a token is returned | Request proceeds without the header | Server enforcement must independently reject | Static header-path assertion; no invalid-token E2E | PARTIAL |
| functions/src/middleware.ts | shouldRequireAppCheck / setupAppCheckMiddleware | REQUIRE_APP_CHECK=true or FUNCTIONS_REQUIRE_APP_CHECK=true | CONDITIONAL_SERVER_VERIFY | No explicit environment-aware bypass; controlled by the same flags | Missing or invalid tokens denied only when a flag is exactly true | Verification error becomes generic UNAUTHORIZED | Missing, malformed, or unset configuration disables enforcement | Static source assertion; no missing/invalid/replay integration test | PARTIAL |
| functions/src/index.ts | setupAppCheckMiddleware before setupAuthMiddleware | Protected routes only; public auth routes precede the middleware | ORDERED_MIDDLEWARE | Depends on environment flag | App Check precedes Firebase Auth if enabled | Stops before auth and protected routers | Entire boundary is skipped when enforcement flags are false | Static source assertion | PARTIAL |
| firebase.json | Functions deployment configuration | All configured environments | NO_REPOSITORY_ENFORCEMENT_DECLARATION | Emulator services declared | Deployed App Check environment cannot be verified from repository configuration | Unknown | Potential production bypass if runtime flags are absent | No deployment-state verification | NOT_IMPLEMENTED |
| functions/src/middleware.ts | getAppCheck().verifyToken | Conditional enforcement enabled | TOKEN_VALIDATION_WITHOUT_CONSUMPTION | Not dynamically tested | Validates signature and claims; replay/limited-use consumption not designed | Invalid token denied | No replay-specific control | No replay test | PARTIAL |
