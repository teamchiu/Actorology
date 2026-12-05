# Daily Check scoped 20-request stress — diagnostic-only evidence

Frozen branch `fix/daily-check-encryption-key-init-race-v0.1`, HEAD `f39312e9487a78bc9e785c6dd564a31731c585d2`. Corrected implementation snapshot `8f7781d9399418b66bd8a5bd545fd3a44b14de59d0e008187f196e0ad7505d53`. Local synthetic emulators only. No functional, storage-mode, rate-limit, retry-policy or timeout change; no Manifest/stage/commit/cloud/deploy/migration. Historical DC-AUDIT-001 independently resolved; independent acceptance remains BLOCKED.

## Reads and retries

Authoritative transaction reads scoped and legacy refs and calls `tx.create` for one target, candidate entirely outside. Rate limiter separately transacts a shared actor counter. Pre-read is non-transactional but transaction re-decides, preventing stale precheck from causing same-identity double write. Direct20 default-options PASS. Instrumented trace over all current experiments: transaction starts596, callback attempts931, completes596, errors0; this is concrete retry activity, not a proof of no potential max-attempt failure under other load. No read-after-write in authoritative callback; `tx.create` follows reads. Root of prior 500/timeout remains unresolved.

