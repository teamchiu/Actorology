# Daily Check scoped 20-request stress — diagnostic-only evidence

Frozen branch `fix/daily-check-encryption-key-init-race-v0.1`, HEAD `f39312e9487a78bc9e785c6dd564a31731c585d2`. Corrected implementation snapshot `8f7781d9399418b66bd8a5bd545fd3a44b14de59d0e008187f196e0ad7505d53`. Local synthetic emulators only. No functional, storage-mode, rate-limit, retry-policy or timeout change; no Manifest/stage/commit/cloud/deploy/migration. Historical DC-AUDIT-001 independently resolved; independent acceptance remains BLOCKED.

## 500 separation

Historical corrected audit: server-side HTTP500 was observed during failing scoped stress, without exception class/message/stack and without ordinal correlation; root source remains UNRESOLVED. Current clean original suite logs exactly two 500s, but after the stress case in two intentionally corrupt-legacy scenarios (`tests/daily-check-identity.integration.test.ts:133-140`). Their origin is `functions/src/dailyCheckStorageMode.ts` invalid legacy guard throwing `DAILY_CHECK_EXISTING_RECORD_INVALID`, then generic `functions/src/middleware.ts` mapper returning 500. They are not evidence that the historical stress500 had this cause. Instrumented 266-request stress: 500=0, application errors55 all `Error: TOO_MANY_REQUESTS` (429). No per-500 ordinal/start/end/stack can be supplied for historical stress because it was not captured then. Do not fabricate them.

Raw local logs: `artifacts/daily-check-scoped-stress-diagnostic/unmodified-original-suite.log`, `instrumented-experiments.log`, `local-server-events.jsonl`. Only synthetic fixtures; no token or raw health answers in structured artifact.

