# Environment and Project Guard Implementation

> LOCAL/PREPRODUCTION HARDENING ONLY
> PRODUCTION WRITE NOT AUTHORIZED
> PRODUCTION PILOT NOT AUTHORIZED
> DIRECT READ NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

The closed runtime states are Emulator, Production Candidate, Missing and Unknown. Emulator eligibility requires Functions and Firestore Emulator evidence, the explicit local Canonical gate and a `demo-*` project. Missing, unknown and mismatched states fail closed.
