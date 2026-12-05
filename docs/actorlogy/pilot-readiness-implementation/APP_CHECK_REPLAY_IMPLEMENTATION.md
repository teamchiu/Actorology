# App Check Replay Local Implementation

> LOCAL ONLY · replay protection default OFF

Client surfaces:

- `src/firebase/config.ts::getLimitedUseAppCheckToken` calls the pinned SDK `getLimitedUseToken`.
- `src/api/apiClient.ts::ApiClientOptions/apiClient` selects the limited-use candidate only inside the Vite test + emulator envelope and removes caller-supplied App Check headers.
- `src/services/checkinSubmission.ts::submitDailyCheck` marks only Daily Check as the candidate.
- `src/stores/useOfflineQueueStore.ts::enqueue` rejects token-bearing payloads.

Backend surface:

- `functions/src/middleware.ts::setupAppCheckMiddleware` consumes a token only for local-test `POST /me/daily-check`.
- `alreadyConsumed` returns `401 APP_CHECK_REPLAY_REJECT`.
- missing/invalid tokens return 401; IAM and service/verification failures return 503 and do not call later middleware.

No production/pilot activation or App Check enforcement change occurred.
