# Daily Check scoped 20-request stress — diagnostic-only evidence

Frozen branch `fix/daily-check-encryption-key-init-race-v0.1`, HEAD `f39312e9487a78bc9e785c6dd564a31731c585d2`. Corrected implementation snapshot `8f7781d9399418b66bd8a5bd545fd3a44b14de59d0e008187f196e0ad7505d53`. Local synthetic emulators only. No functional, storage-mode, rate-limit, retry-policy or timeout change; no Manifest/stage/commit/cloud/deploy/migration. Historical DC-AUDIT-001 independently resolved; independent acceptance remains BLOCKED.

## Exact test

`tests/daily-check-identity.integration.test.ts:59-76`: `A/H: 20 concurrent HTTP submissions, one authoritative and one canonical record`. POST `http://127.0.0.1:15001/demo-actorology-step2f/asia-northeast3/api/me/daily-check`; first check is Promise.all of20 calls. Each `post` uses `AbortSignal.timeout(55000)` at line52; harness Vitest `--testTimeout=60000`, `--hookTimeout=60000`, maxWorkers1. Expected >=1 200, all statuses 200 or429, exact scoped doc one, candidate one, authoritative createTime <= candidate createTime. Prior failing stack: `TimeoutError: The operation was aborted due to timeout` at fetch line50, test line62, before assertions. Classification CLIENT_TIMEOUT; historical server500 source UNKNOWN. Clean run14/14 PASS; first outcome12×200,8×429, record1/candidate1.

