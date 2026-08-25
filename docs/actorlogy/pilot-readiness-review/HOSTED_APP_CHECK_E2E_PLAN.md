# Hosted App Check E2E Plan

> Status: PILOT_READINESS_GAP_CLOSURE_REVIEW · APRR-0.1-DRAFT · REVIEW ONLY
>
> PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
> PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
> MIGRATION AUTHORIZATION = NOT ACTIVE
> CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE
> DEPLOYMENT AUTHORIZATION = NOT ACTIVE

Run only after a dedicated hosted Web/PWA candidate exists and separate implementation authorization is active. Use synthetic accounts and synthetic Daily Check payloads.

Required cases:

- A — valid App Check token: request reaches the remaining Auth, membership, approval, consent, role, project, validation, rate-limit, idempotency, and feature gates.
- B — missing App Check token: request is denied before business write behavior.
- C — invalid App Check token: malformed, expired, or valid-but-wrong-project tokens are denied before business write behavior.

Recommended cases:

- D — replay a consumed limited-use token: APP_CHECK_REPLAY_REJECT.
- E — acquire a fresh limited-use token and retry the same key/payload: SAME_LOGICAL_SUBMISSION.

Capture hosting URL class, non-secret project/app identifiers, build/commit, provider/enforcement state, request case ID, HTTP/result code, privacy-safe server audit result, and timestamp. Do not capture token values, raw answers, user identity, or secrets. All A–C cases require actual hosted PASS evidence before Pilot authorization; D–E become required if replay consumption is implemented.
