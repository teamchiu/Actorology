# App Check Hardening Implementation

> LOCAL/PREPRODUCTION HARDENING ONLY
> PRODUCTION WRITE NOT AUTHORIZED
> PRODUCTION PILOT NOT AUTHORIZED
> DIRECT READ NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

Protected requests retain verified-token enforcement when configured. Missing or malformed App Check configuration, missing token, invalid token and verification error are closed outcomes for the Canonical candidate.

The only bypass requires all of: explicit bypass flag, explicit preproduction test-mode flag, Functions Emulator evidence, Firestore Emulator evidence, and a safe `demo-*` project. No Production fallback exists.
