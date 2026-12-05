# Closed Actor Pilot Daily Check limiter policy

Authority: Product Owner attachment `ACTOR PILOT RELEASE BLOCKER 01 — DAILY CHECK PILOT RATE-LIMITER CORRECTION`, current task. Local implementation and synthetic emulator acceptance only. No stage, commit, Manifest promotion, cloud change or deployment.

`ACTOROLOGY_DAILY_CHECK_RATE_LIMIT_MODE=PILOT_IDEMPOTENT_ONLY` is an explicit server configuration. Missing, malformed, whitespace-padded and unknown values resolve to `LEGACY_TRANSACTIONAL`. No request body/header/capability reads select this mode. Production/default absence never activates bypass. Future Pilot activation requires independent verification of deployed server configuration and the separate App Check/Hosted E2E/security release gates.

The accepted product trade-off removes only the shared-document `daily_check_actor` application attempt limiter from the closed Pilot Daily Check route. It is not a replacement for authentication, approved actor status, production membership, consent, authoritative server identity/date, input validation or immutable idempotency. It does not supply anonymous/public access or abuse-rate guarantees. Other endpoints keep all existing limiter behavior. No Redis, slots, shards, permits or generic limiter platform is introduced.

The historical limiter gRPC code-10 lock-timeout evidence is preserved. HISTORICAL 55S CLIENT TIMEOUT = UNRESOLVED HISTORICAL CAUSE. Passing new-mode runs cannot retrospectively explain it.
