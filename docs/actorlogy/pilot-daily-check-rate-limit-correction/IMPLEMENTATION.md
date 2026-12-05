# Narrow implementation and scope matrix

| Current gap / invariant | Correction or preservation | File boundary |
|---|---|---|
| Confirmed same-actor attempt-limiter hot document | Exact server-only two-state resolver and conditional invocation | New `functions/src/dailyCheckRateLimitMode.ts`; three-line gate plus import in `functions/src/routes/me.ts` |
| Safe default | Missing/invalid → legacy, exact explicit value → Pilot | Resolver/unit tests |
| Auth/App Check/approval/membership/consent | Existing order and middleware unchanged | Protected middleware, auth router and index hashes |
| Morning validation | Existing validation before lookup unchanged | Protected `morningIntake.ts` hash |
| Existing-record retry | Existing short-circuit and immutability unchanged | Existing route body except limiter condition |
| Authoritative transaction → Canonical → response | Unchanged, tested separately | Protected identity/storage/writePath hashes |
| Offline/cold-offline/UI/encryption | No implementation changes; regression only | Protected frontend and prior evidence hashes |
| Historical failure evidence | Not edited or relabeled | Previous diagnostic artifacts/documents retained |

Server-only resolver follows the existing storage-mode resolver convention but is orthogonal to storage mode. No storage default changes: `LEGACY_COMPAT` remains the fallback. A legacy-mode route invokes the original `assertRateLimit('daily_check_actor', actorId, DAILY_CHECK_RATE_LIMIT)` at its original location. Pilot mode skips that operation only. Exact-existing reuse already skipped the limiter before this correction; that behavior is retained.

No new runtime logging is added: existing PII-safe audit logging suffices; avoiding new event fields limits privacy drift. Mode selection, timing and HTTP distributions are captured only by synthetic test evidence.

Actual acceptance uses disposable Functions compilation from the current source and localhost Auth/Firestore/Functions demo emulators. There is no compiled-function behavioral instrumentation, no override of transaction retry policy, no source timeout changes and no response mocking in HTTP stress tests. Browser regression still uses its preexisting clearly labeled synthetic 429/503/500/identity probes separately from actual emulator POST journeys.
