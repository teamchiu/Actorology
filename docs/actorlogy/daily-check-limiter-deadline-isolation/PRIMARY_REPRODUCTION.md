# Primary black-box reproduction

First valid fresh run with only error-only capture: 20 simultaneous synthetic POSTs, one actor, one KST date, scoped storage, normal 30s/20/20 Function config, 55s client timeout. Distribution: 1×200, 0×429, 19×JSON 500, 0 client timeout. Per instruction it stopped on this first failure, not after 20 runs.

First completed 500: client ordinal `PRIMARY-1-08`, 2026-09-29T12:25:12.288Z to 12:25:41.085Z (28,797ms), application request ID `cf4d1dea-21aa-4d6b-abb1-ff226f2ed7fd`, HTTP code `500`. Error-only server log at 12:25:41.077Z: `Error`, code `10`, safe message `10 ABORTED: Transaction lock timeout.`; stack origin `@grpc/grpc-js` receive status. Same application request ID joins client and server evidence. Nineteen server error captures matched nineteen JSON 500 responses.

Immediate / +5s / +15s / +30s postconditions were identical: authoritative scoped 1, legacy 0, Canonical candidate 1, limiter count 1, lock 0. Emulator Auth/Firestore/Functions ports were alive at failure. No timeout occurred in this fresh run; the historical ~55s timeout request state remains unavailable. Full outcomes and emulator stdout/stderr are in `artifacts/daily-check-limiter-deadline-isolation/primary-2026-09-29T12-24-48-664Z.*`.
