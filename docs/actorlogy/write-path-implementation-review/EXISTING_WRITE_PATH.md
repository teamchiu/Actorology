# Existing Write Path

> REVIEW ONLY. IMPLEMENTATION NOT AUTHORIZED. PRODUCTION WRITE NOT AUTHORIZED. DEPLOYMENT NOT AUTHORIZED. MIGRATION NOT AUTHORIZED.

## Inventory

| order | stage | filePath | symbol | responsibility | inputType | outputType | authority | sideEffect | testCoverage |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Actor UI | src/routes/me/checkin.tsx | CheckinPage / completeCheckin | Collect six legacy Daily Check answers, calculate optimistic legacy metrics, and submit or queue. | Partial<DailyAnswers> | UI completion, locked, queued, or error state | CLIENT_UNTRUSTED | Updates React state, local draft/cache, or encrypted offline queue. | src/__tests__/secure.test.ts; exact encrypted offline queue behavior test NOT_FOUND |
| 2 | Client Form State | src/stores/useCheckinDraftStore.ts | useCheckinDraftStore | Hold actor-scoped draft answers and step state. | CheckinDraft | Persisted draft state | CLIENT_UNTRUSTED | Local browser storage only. | NOT_FOUND |
| 3 | Submission Function | src/services/checkinSubmission.ts | submitDailyCheck | Remove client userId from transport and serialize date, productionId, and answers. | DailyCheckSubmission | Promise<DailyCheckSubmissionResponse> | CLIENT_TRANSPORT | Calls API client. | src/__tests__/secure.test.ts; src/__tests__/authPlumbing.test.ts |
| 4 | API Client | src/api/apiClient.ts | apiClient | Attach Firebase ID token and optional App Check token, then fetch the protected endpoint. | endpoint string + RequestInit | Parsed JSON or ApiError | CLIENT_TRANSPORT | HTTPS request. | src/__tests__/authPlumbing.test.ts |
| 5 | Functions Route | functions/src/index.ts | api / app.use(meRouter) | Expose Express app through Firebase Functions and mount protected routes. | HTTPS request | HTTPS response | SERVER_BOUNDARY | Dispatches protected request. | src/__tests__/secure.test.ts |
| 6 | Authentication | functions/src/middleware.ts | setupAuthMiddleware | Verify Firebase ID token and resolve requester profile from verified uid. | Authorization Bearer token | res.locals.uid, role, requesterProfile | SERVER_AUTHORITY | Firebase Auth verification and user profile read. | src/__tests__/secure.test.ts; src/__tests__/authPlumbing.test.ts |
| 7 | Approval / Membership | functions/src/routes/me.ts | POST /me/daily-check lines 55-73 | Require approved actor role and membership in requested production. | RequesterProfile + untrusted productionId | verified actorId + productionId or 403 | SERVER_AUTHORITY | None after middleware profile read. | src/__tests__/secure.test.ts |
| 8 | Consent | functions/src/serviceConsent.ts | validateRequiredServiceConsent | Require accepted, current, non-revoked daily_check_privacy consent. | Consent document data | ServiceConsentErrorCode \| null | SERVER_AUTHORITY | None; route reads consent document. | src/__tests__/serviceConsent.test.ts; src/__tests__/secure.test.ts |
| 9 | Request Validation | functions/src/scienceEngine.ts | normalizeDailyAnswers | Validate six legacy answer fields and optional demandingScene. | unknown request answers | DirectDailyAnswers or error | SERVER_VALIDATION | None. | src/__tests__/secure.test.ts; exact normalizeDailyAnswers unit test NOT_FOUND |
| 10 | Firestore Write | functions/src/routes/me.ts | POST /me/daily-check transaction / tx.create | Read for duplicate, compute legacy metrics, then create one server-owned legacy check-in record. | verified identity, normalized answers, legacy metrics | created or existing check-in | SERVER_WRITE_OWNER | Reads history/health/rate-limit documents and creates checkins/{actorId}_{date}. | src/__tests__/secure.test.ts (static); emulator coverage NOT_FOUND |
| 11 | Response | functions/src/routes/me.ts | respondWithExistingCheckin / res.json | Return success, existing flag, server date, productionId, and legacy metrics. | created or existing legacy record | DailyCheckSubmissionResponse-compatible JSON | SERVER_RESPONSE | HTTP response. | src/__tests__/secure.test.ts |
| 12 | UI State | src/routes/me/checkin.tsx | complete / error branches | Cache metrics, clear draft, show completion/queue/lock/error state. | response or ApiError | React UI state | CLIENT_PRESENTATION | Local cache, draft and queue mutation. | src/__tests__/secure.test.ts; src/__tests__/launchBlockers.test.ts |

## Exact entry point

| item | value |
| --- | --- |
| clientSubmitFunction | src/services/checkinSubmission.ts#submitDailyCheck |
| apiEndpoint | POST /api/me/daily-check (proxy) or POST {VITE_API_BASE_URL}/me/daily-check |
| functionsRoute | functions/src/routes/me.ts#meRouter.post('/me/daily-check') |
| handler | Inline async Express route handler at functions/src/routes/me.ts:53 |
| serviceLayer | NOT_FOUND |
| firestoreWriteCall | functions/src/routes/me.ts:127-144 db().runTransaction; tx.create(checkinRef, record) |
| collectionDocumentPath | checkins/${actorId}_${localDateStr()} |
| serverTimestamp | FieldValue.serverTimestamp() for createdAt and updatedAt |
| actorIdentityResolution | Verified Firebase ID token uid in setupAuthMiddleware -> res.locals.uid |
| projectIdentityResolution | req.body.productionId trimmed then checked against requesterProfile.productionIds |
| clientDateAuthority | Ignored; server localDateStr() is used |
| firestoreDataInspectionPerformed | false |
