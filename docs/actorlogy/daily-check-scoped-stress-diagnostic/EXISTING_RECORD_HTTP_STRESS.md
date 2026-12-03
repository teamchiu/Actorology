# Daily Check scoped 20-request stress — diagnostic-only evidence

Frozen branch `fix/daily-check-encryption-key-init-race-v0.1`, HEAD `f39312e9487a78bc9e785c6dd564a31731c585d2`. Corrected implementation snapshot `8f7781d9399418b66bd8a5bd545fd3a44b14de59d0e008187f196e0ad7505d53`. Local synthetic emulators only. No functional, storage-mode, rate-limit, retry-policy or timeout change; no Manifest/stage/commit/cloud/deploy/migration. Historical DC-AUDIT-001 independently resolved; independent acceptance remains BLOCKED.

## Existing scoped state

Valid scoped record was pre-established by the approved local HTTP path. 2×20 subsequent requests: both runs 20×200, 429/422/503/500/timeout0, final scoped1/legacy0/candidate1. In `routes/me.ts`, exact-existing shortcut precedes limiter; no fresh authoritative transaction is required for these requests, though Canonical reconciliation may still run. Cannot attribute fresh failure to transaction contention solely from this contrast because current fresh also passed.

