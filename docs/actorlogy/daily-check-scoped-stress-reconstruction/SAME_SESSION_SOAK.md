# Same-emulator reuse soak

Planned: at least 30 fresh synthetic identities × 20 requests in one emulator session, stop on first failure. The first valid clean-session 20-request iteration failed (0×200/7×429/4×500/9×timeout). The soak was stopped immediately; completed valid iterations: **1/30**. No stability claim is made. See `sequence-01.json` for request timings and pre-teardown postcondition.
