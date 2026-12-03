# Root-cause input

The prior minimal-perturbation local diagnostic captured a fresh 20-request full-route run of 1×200/19×JSON 500, with matching application request IDs and Firestore/gRPC code 10 `ABORTED: Transaction lock timeout`. Mode A, which retains real HTTP/auth/limiter but excludes authoritative and Canonical writes, reproduced the identical exception. Mode B without limiter passed 100/100; Mode C with limiter but without Canonical failed. See `docs/actorlogy/daily-check-limiter-deadline-isolation/` and `artifacts/daily-check-limiter-deadline-isolation/daily-check-limiter-deadline-isolation.v0.1.json`.

Conclusion limited to reproduced JSON 500: same-actor shared limiter document contention. The separate historical ~55-second client timeout remains **UNRESOLVED**; no design here reclassifies it. A deliberate 30-second Functions deadline probe had a different log/socket signature. TimeoutSeconds 30, concurrency 20, and maxInstances 20 remain unchanged.
