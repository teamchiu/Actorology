# Replay, Idempotency and Retry Evidence

App Check token uniqueness remains separate from business idempotency.

- Offline payload persistence contains no App Check token.
- Each `submitDailyCheck` network attempt reaches token acquisition anew; no token is cached in the queue.
- A consumed token is rejected as `APP_CHECK_REPLAY_REJECT` before Auth/write.
- A fresh token does not change the existing actor/day Legacy retry meaning.
- Existing canonical same-key/same-payload behavior remains `SAME_LOGICAL_SUBMISSION`.
- Existing same-key/mutated-payload behavior remains `IDEMPOTENCY_CONFLICT`.

No new Legacy request field was added. `LEGACY_BUSINESS_IDEMPOTENCY_DECISION_REQUIRED` remains P1.
