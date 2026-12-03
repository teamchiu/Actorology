# Local diagnostic baseline

Branch `fix/daily-check-encryption-key-init-race-v0.1`; HEAD `f39312e9487a78bc9e785c6dd564a31731c585d2`; staged files 0. The 32 implementation-file hashes in the corrected independent-audit artifact match the current files with drift 0. Snapshot: `8f7781d9399418b66bd8a5bd545fd3a44b14de59d0e008187f196e0ad7505d53`.

Prior valid failed clean-emulator 20-request run: 0×200/7×429/4×500/9×55-second client timeout, limiter count 13 with lock, immediate authoritative/scoped/legacy/candidate counts all 0. This is the diagnostic target, not a proof of limiter acceptance for exactly 13 requests.

Scope: synthetic local emulator diagnostic only. Runtime behavior, Rules, timeout, limiter, transaction policy, Manifest, cloud, migration, stage, commit and deploy remain prohibited. Existing dirty files are preserved.
