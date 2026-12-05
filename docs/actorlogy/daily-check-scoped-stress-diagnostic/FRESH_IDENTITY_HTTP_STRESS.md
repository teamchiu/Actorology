# Daily Check scoped 20-request stress — diagnostic-only evidence

Frozen branch `fix/daily-check-encryption-key-init-race-v0.1`, HEAD `f39312e9487a78bc9e785c6dd564a31731c585d2`. Corrected implementation snapshot `8f7781d9399418b66bd8a5bd545fd3a44b14de59d0e008187f196e0ad7505d53`. Local synthetic emulators only. No functional, storage-mode, rate-limit, retry-policy or timeout change; no Manifest/stage/commit/cloud/deploy/migration. Historical DC-AUDIT-001 independently resolved; independent acceptance remains BLOCKED.

## Five clean identities

| Kind | Round | N | 200 | 429 | Other 4xx | 500 | Timeout | Authoritative / Legacy / Scoped / Candidate | Wall ms | Max latency ms | Result |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| fresh | 1 | 20 | 20 | 0 | 0 | 0 | 0 | 1/0/1/1 | 16683 | 16645 | PASS |
| fresh | 2 | 20 | 12 | 8 | 0 | 0 | 0 | 1/0/1/1 | 18357 | 18327 | PASS |
| fresh | 3 | 20 | 13 | 7 | 0 | 0 | 0 | 1/0/1/1 | 3728 | 3709 | PASS |
| fresh | 4 | 20 | 12 | 8 | 0 | 0 | 0 | 1/0/1/1 | 7614 | 7584 | PASS |
| fresh | 5 | 20 | 12 | 8 | 0 | 0 | 0 | 1/0/1/1 | 7335 | 7302 | PASS |

Each run used a unique synthetic authenticated actor, same A production and server KST date within its own run. All five final states scoped1/legacy0/candidate1, no hidden second logical record. No failed run discarded: current five have none. Historical two failing suite runs are preserved in previous audit.

