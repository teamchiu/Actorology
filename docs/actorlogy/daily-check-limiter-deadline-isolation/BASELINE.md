# Baseline

- Branch: `fix/daily-check-encryption-key-init-race-v0.1`; HEAD: `f39312e9487a78bc9e785c6dd564a31731c585d2`.
- Corrected 32-file snapshot: `8f7781d9399418b66bd8a5bd545fd3a44b14de59d0e008187f196e0ad7505d53`; start and final comparison 32/32 match.
- Existing 17 tracked modifications and unrelated untracked files were preserved. Staged files: 0. No Manifest, implementation, Rules, environment, package, Firebase or cloud change.
- Synthetic local project only: `demo-actorology-step2f`, ports 15001/18080/19099. No real actor data.
- `functions/src/index.ts`: timeoutSeconds 30, concurrency 20, maxInstances 20. HTTP client timeout 55 seconds.
- DC-AUDIT-001 remains independently resolved. Corrected independent audit and final local acceptance remain BLOCKED.
