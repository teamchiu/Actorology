# Daily Check scoped 20-request stress — diagnostic-only evidence

Frozen branch `fix/daily-check-encryption-key-init-race-v0.1`, HEAD `f39312e9487a78bc9e785c6dd564a31731c585d2`. Corrected implementation snapshot `8f7781d9399418b66bd8a5bd545fd3a44b14de59d0e008187f196e0ad7505d53`. Local synthetic emulators only. No functional, storage-mode, rate-limit, retry-policy or timeout change; no Manifest/stage/commit/cloud/deploy/migration. Historical DC-AUDIT-001 independently resolved; independent acceptance remains BLOCKED.

## Separate shared-document contention

`functions/src/rateLimit.ts`: `DAILY_CHECK_RATE_LIMIT` maxRequests12 per hour, lockout15min; `assertRateLimit` transacts `_rate_limits/daily_check_actor_*`. Fresh path does two document pre-reads then limiter. If first accepted request writes scoped before another request's pre-read, that other request reuses existing and bypasses limiter. Hence 20×200 can coexist with a 12/hour creation-path policy; 12×200/8×429 is also observed. Current trace errors55 were `TOO_MANY_REQUESTS`, not generic 500. No intended429 became500/timeout in current runs. In historical failing runs, that mapping cannot be determined.

