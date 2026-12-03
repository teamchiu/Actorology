# Daily Check scoped 20-request stress — diagnostic-only evidence

Frozen branch `fix/daily-check-encryption-key-init-race-v0.1`, HEAD `f39312e9487a78bc9e785c6dd564a31731c585d2`. Corrected implementation snapshot `8f7781d9399418b66bd8a5bd545fd3a44b14de59d0e008187f196e0ad7505d53`. Local synthetic emulators only. No functional, storage-mode, rate-limit, retry-policy or timeout change; no Manifest/stage/commit/cloud/deploy/migration. Historical DC-AUDIT-001 independently resolved; independent acceptance remains BLOCKED.

## Two repetitions per level

| Kind | Round | N | 200 | 429 | Other 4xx | 500 | Timeout | Authoritative / Legacy / Scoped / Candidate | Wall ms | Max latency ms | Result |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| ramp | 1 | 1 | 1 | 0 | 0 | 0 | 0 | 1/0/1/1 | 201 | 175 | PASS |
| ramp | 1 | 2 | 2 | 0 | 0 | 0 | 0 | 1/0/1/1 | 3450 | 3425 | PASS |
| ramp | 1 | 4 | 4 | 0 | 0 | 0 | 0 | 1/0/1/1 | 3324 | 3297 | PASS |
| ramp | 1 | 8 | 8 | 0 | 0 | 0 | 0 | 1/0/1/1 | 3721 | 3694 | PASS |
| ramp | 1 | 12 | 12 | 0 | 0 | 0 | 0 | 1/0/1/1 | 3782 | 3764 | PASS |
| ramp | 1 | 16 | 12 | 4 | 0 | 0 | 0 | 1/0/1/1 | 3625 | 3609 | PASS |
| ramp | 1 | 20 | 12 | 8 | 0 | 0 | 0 | 1/0/1/1 | 7750 | 7720 | PASS |
| ramp | 2 | 1 | 1 | 0 | 0 | 0 | 0 | 1/0/1/1 | 187 | 155 | PASS |
| ramp | 2 | 2 | 2 | 0 | 0 | 0 | 0 | 1/0/1/1 | 2878 | 2863 | PASS |
| ramp | 2 | 4 | 4 | 0 | 0 | 0 | 0 | 1/0/1/1 | 3524 | 3499 | PASS |
| ramp | 2 | 8 | 8 | 0 | 0 | 0 | 0 | 1/0/1/1 | 3453 | 3434 | PASS |
| ramp | 2 | 12 | 12 | 0 | 0 | 0 | 0 | 1/0/1/1 | 3692 | 3667 | PASS |
| ramp | 2 | 16 | 12 | 4 | 0 | 0 | 0 | 1/0/1/1 | 3586 | 3559 | PASS |
| ramp | 2 | 20 | 12 | 8 | 0 | 0 | 0 | 1/0/1/1 | 12864 | 12847 | PASS |

No current threshold for 500/timeout at n<=20. Rate-limit429 starts at16 in both ramp rounds. This does not prove the historical failures were random or infrastructural.

