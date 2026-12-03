# Final limiter/deadline isolation report

The reproduced failure is a same-actor Firestore rate-limiter transaction contention failure, not a proven 30-second Functions termination. The first minimal black-box run yielded 1×200/19×500; Mode A limiter-only reproduced the same gRPC code-10 lock timeout, Mode B without limiter passed 100/100, and Mode C failed without Canonical. Mode D's five clean control rounds do not negate PRIMARY's failure. The deliberate 30s deadline probe showed a different socket-hang-up signature.

All diagnostic branches and error-only handler hooks were installed in OS-temp compiled emulator output, byte-backed up, and restored. All 32 corrected implementation hashes still match the frozen snapshot. No Manifest, stage, commit, cloud change, migration, deploy, or production data access occurred. The separate Firestore debug file from the original failure and the historical ~55s timeout server state are unavailable; no claim is made about their exact internal origin.

Recommended next gate: rate-limiter architecture correction **review**, with explicit new authority before any implementation. DC-AUDIT-001 remains independently resolved. Corrected independent audit and final local acceptance remain BLOCKED. Commit eligibility and deployment/activation remain NO.
