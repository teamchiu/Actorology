# App Check Replay Implementation Scope

> Status: PILOT_READINESS_IMPLEMENTATION_AUTHORIZATION_REVIEW · APRIR-0.1-DRAFT · REVIEW ONLY
>
> PILOT READINESS IMPLEMENTATION AUTHORIZATION = NOT ACTIVE
> PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
> PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
> DEPLOYMENT AUTHORIZATION = NOT ACTIVE
> MIGRATION AUTHORIZATION = NOT ACTIVE
> CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE

## Installed SDK Evidence

| packageName | version |
| --- | --- |
| firebaseWebSdk | 12.11.0 |
| firebaseAppCheckPackage | 0.11.2 |
| functionsFirebaseAdmin | 13.10.0 |
| functionsFirebaseFunctions | 7.2.5 |

## Client Exact Surface

| surface | filePath | symbol | api | behavior | scope | timing |
| --- | --- | --- | --- | --- | --- | --- |
| initialization | src/firebase/config.ts | initializeAppCheck |  |  |  |  |
| currentAcquisition | src/firebase/config.ts | getAppCheckToken | getToken(appCheck, false) | cached standard token allowed; returns null on failure |  |  |
| headerConstruction | src/api/apiClient.ts | apiClient |  | header omitted when acquisition returns null |  |  |
| limitedUseCandidate | src/firebase/config.ts | getLimitedUseAppCheckToken | getLimitedUseToken(appCheck) |  | POST /api/me/daily-check only | once per actual network attempt, never at enqueue time |

## Backend Exact Surface

| surface | filePath | symbol | api | consume | condition | result | httpStatus | continue |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| currentVerification | functions/src/middleware.ts | setupAppCheckMiddleware | getAppCheck().verifyToken(appCheckToken) | false |  |  |  |  |
| consumptionCandidate | functions/src/middleware.ts | setupAppCheckMiddleware | getAppCheck().verifyToken(appCheckToken, { consume: true }) |  |  |  |  |  |
| alreadyConsumedCandidate |  |  |  |  | verified.alreadyConsumed === true | APP_CHECK_REPLAY_REJECT | 401 | false |

## Middleware Ordering

- setupMiddleware: CORS, JSON, /api normalization, requestId
- public authRouter
- setupAppCheckMiddleware
- setupAuthMiddleware
- me/staff/admin routers
- setupErrorHandler

App Check verification/consumption stays before Firebase Auth and before any Daily Check read/write; public routes stay outside App Check

## Official Semantics

| field | value |
| --- | --- |
| limitedUseToken | A newly minted token intended for non-Firebase backends protected with replay protection |
| consumeTrue | Adds a network round trip and marks the verified token consumed |
| alreadyConsumed | The Admin SDK reports true but does not automatically reject; application code must reject |
| consumeOmitted | Does not check or consume prior use |
| iam | The verifying service account needs Firebase App Check Token Verifier |
