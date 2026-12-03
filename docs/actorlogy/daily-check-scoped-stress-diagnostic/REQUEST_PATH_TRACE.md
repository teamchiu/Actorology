# Daily Check scoped 20-request stress — diagnostic-only evidence

Frozen branch `fix/daily-check-encryption-key-init-race-v0.1`, HEAD `f39312e9487a78bc9e785c6dd564a31731c585d2`. Corrected implementation snapshot `8f7781d9399418b66bd8a5bd545fd3a44b14de59d0e008187f196e0ad7505d53`. Local synthetic emulators only. No functional, storage-mode, rate-limit, retry-policy or timeout change; no Manifest/stage/commit/cloud/deploy/migration. Historical DC-AUDIT-001 independently resolved; independent acceptance remains BLOCKED.

## Route ordering

20 HTTP clients → Functions emulator → App Check/auth middleware → approved actor/trusted membership/consent → scoped+legacy pre-read → existing short-circuit or rate-limit transaction → history/health read → scoped+legacy authoritative transaction → post-commit Canonical coordinator → HTTP response. Exact source `functions/src/routes/me.ts:63-268`.

`functions/src/index.ts` installs App Check/auth middleware, then `meRouter`; `functions/src/middleware.ts:215-320` maps uncategorized errors to sterile 500 and only logs public status/code/message. `functions/src/routes/me.ts` exact existing check before rate-limit, so existing20 may all200. Rate limit is a separate Firestore transaction. Authoritative read-both transaction creates one and re-evaluates storage decision. Canonical coordinator after accepted existing or successful commit; a Canonical internal failure after Legacy success is caught and reconciled, not rolled back. Requests may await Firestore reads, limiter contention, transaction attempts or Canonical idempotency. The historical timeout phase is unobservable.

