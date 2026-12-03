# Daily Check scoped 20-request stress — diagnostic-only evidence

Frozen branch `fix/daily-check-encryption-key-init-race-v0.1`, HEAD `f39312e9487a78bc9e785c6dd564a31731c585d2`. Corrected implementation snapshot `8f7781d9399418b66bd8a5bd545fd3a44b14de59d0e008187f196e0ad7505d53`. Local synthetic emulators only. No functional, storage-mode, rate-limit, retry-policy or timeout change; no Manifest/stage/commit/cloud/deploy/migration. Historical DC-AUDIT-001 independently resolved; independent acceptance remains BLOCKED.

## Causal isolation

20 concurrent operations mirrored route's two-ref read/redecide/create-one callback but omitted HTTP, auth, limiter/history and Canonical. SDK retry setting was not changed. Completion20/failure0, max duration3702ms, final scoped1/legacy0, candidate0 NOT_APPLICABLE. Original separate integration direct transaction uses explicit maxAttempts20; this diagnostic deliberately kept default route-like transaction options. Direct PASS does not replace failing HTTP evidence. See `direct-results.json`.

