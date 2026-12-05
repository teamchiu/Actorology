# App Check Implementation Scope

> REVIEW ONLY
> IMPLEMENTATION NOT AUTHORIZED
> PRODUCTION WRITE NOT AUTHORIZED
> PRODUCTION PILOT NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> APP CHECK CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

## Exact Inventory

| filePath | symbol | currentBehavior | environmentControl | productionBehavior | emulatorBehavior | failureBehavior | testCoverage |
| --- | --- | --- | --- | --- | --- | --- | --- |
| src/firebase/config.ts | appCheckSiteKey / initializeAppCheck | Initializes Web reCAPTCHA v3 only when a site key exists and emulator mode is false | VITE_FIREBASE_APP_CHECK_SITE_KEY plus !useEmulator | Initialization is skipped when the site key is absent | Initialization is skipped; optional non-production debug token may be set | Initialization absence produces a null App Check instance | Static source assertions only |
| src/firebase/config.ts | getAppCheckToken | Returns a token when available | Client App Check instance | Returns null when not initialized or token retrieval fails | Returns null | Logs a generic warning and returns null | Mocked as null in unit setup |
| src/api/apiClient.ts | apiClient | Adds X-Firebase-AppCheck only when getAppCheckToken returns a token | None beyond client initialization | Request proceeds without the header when token is null | Request proceeds without the header | No client fail-closed behavior | Static source assertions only |
| functions/src/middleware.ts | shouldRequireAppCheck | Returns true only for exact lowercase true in REQUIRE_APP_CHECK or FUNCTIONS_REQUIRE_APP_CHECK | Two process environment variables | Unset, malformed, mixed-case, or false values disable enforcement | Normally bypassed by leaving variables unset | Configuration parse failure is indistinguishable from intentional OFF | Static source assertions only |
| functions/src/middleware.ts | setupAppCheckMiddleware | Checks protected requests before Auth when enforcement is enabled; OPTIONS bypasses | shouldRequireAppCheck | Missing and invalid tokens return the shared UNAUTHORIZED contract only when enforcement is on | Implicit bypass when enforcement variables are not true | Missing token and verifyToken error become HTTP 401; disabled enforcement proceeds | No behavioral App Check emulator test |
| functions/src/index.ts | setupAppCheckMiddleware(app) before setupAuthMiddleware(app) | App Check precedes Auth for protected routers | Middleware registration order | All me/staff/admin routes share the conditional policy | Same ordering with conditional bypass | Rejected before Auth when enabled | Static source assertion via architecture register |
| functions/src/routes/auth.ts | authRouter mounted before App Check | healthz and both check-email paths are public route exclusions | Router ordering | Excluded from App Check and Auth | Same | Rate limits protect check-email; healthz is liveness-only | Rate-limit unit/static coverage, not App Check exclusion behavior |
| firebase.json | functions deployment configuration | No repository declaration requiring App Check enforcement | Deployment environment outside this file | Cannot prove enforcement from repository config | Emulator ports only | Missing deployment configuration does not fail repository validation | None |

## PARTIAL Reasons

- Server enforcement is conditional on exact environment strings and is not bound to a closed runtime environment state
- Unset and malformed enforcement values disable verification instead of marking the Canonical production candidate ineligible
- Client token absence or retrieval failure allows the API request to continue without X-Firebase-AppCheck
- Emulator bypass is implicit rather than an explicit verified emulator decision
- No exact approved production project identity participates in the App Check decision
- No behavioral regression test proves missing, invalid, malformed-config, wrong-project, or unknown-environment failure
- No repository deployment declaration proves production enforcement
- App Check replay or token-consumption posture is undecided

## Candidate

| state | behavior |
| --- | --- |
| productionCandidate | Require verified App Check outcome, closed environment identity, exact future approved project, and server-owned gate; otherwise candidate OFF |
| emulator | Permit only an explicit emulator bypass with emulator hosts/runtime and demo-* project |
| unknownEnvironment | DENY_CANONICAL_CANDIDATE |
| missingConfig | CANONICAL_CANDIDATE_OFF |
| invalidAppCheck | CANONICAL_CANDIDATE_OFF |
| legacy | Legacy endpoint validation, transaction, authority, and public response remain unchanged |


Allowed existing files:

- functions/src/middleware.ts
- functions/src/routes/me.ts
- functions/src/writePath/featureGates.ts
- functions/src/writePath/auditEvent.ts
- functions/src/writePath/types.ts

Allowed new files:

- functions/src/writePath/preproductionHardeningGate.ts
