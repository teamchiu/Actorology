# Step 2I Limitations

> LOCAL/PREPRODUCTION HARDENING ONLY
> PRODUCTION WRITE NOT AUTHORIZED
> PRODUCTION PILOT NOT AUTHORIZED
> DIRECT READ NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

- External reCAPTCHA/App Check Browser E2E remains blocked locally.
- The Step 2F scope checker rejects the exact Step 2I runtime paths and package scripts because its pre-Step-2I allowlist is frozen; its security semantics were not relaxed.
- APPHR and APHIR review validators reject their intentionally frozen pre-implementation runtime pins after the authorized Step 2I candidate changes; their authoritative sources and validators were not modified.
- App Check replay/token-consumption policy remains undecided.
- Exact Production Firebase project ID remains undecided.
- Retention periods, quantitative alert thresholds and exact Pilot participant count remain Product Owner decisions.
- Body ASDC-PHY-02 ANSWERED remains BLOCKED.
- Support remains DEFERRED.
- Production, migration, backfill, deployment, push, PR and merge were not performed.
