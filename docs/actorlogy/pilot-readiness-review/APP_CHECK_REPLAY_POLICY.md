# App Check Replay Policy

> Status: PILOT_READINESS_GAP_CLOSURE_REVIEW · APRR-0.1-DRAFT · REVIEW ONLY
>
> PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
> PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
> MIGRATION AUTHORIZATION = NOT ACTIVE
> CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE
> DEPLOYMENT AUTHORIZATION = NOT ACTIVE

General endpoints use a standard enforced App Check token. POST /api/me/daily-check is a candidate for a Web limited-use token acquired immediately before network delivery, sent only in X-Firebase-AppCheck, and verified by the Admin SDK with token consumption enabled.

Candidate behavior:

1. The offline queue stores the business request and idempotency key, never an App Check token.
2. On reconnect or retry, the client acquires a fresh limited-use token.
3. The server verifies and consumes the token before accepting the Daily Check write path. The verification service account must hold the least-privilege Firebase App Check Token Verifier IAM role, and the role binding must be reviewed without exposing credentials.
4. A token already consumed returns APP_CHECK_REPLAY_REJECT; HTTP 401 is the review candidate, subject to implementation authorization.
5. Failures log only closed outcome/result fields—never token, raw request, answers, or identity.

Firebase documents replay protection as beta and limited-use tokens as single-consumption tokens. Server consumption adds a network round trip and can affect latency, quotas, and cost. Those impacts require hosted measurement and quota review before implementation authorization. This review implements none of this behavior.
