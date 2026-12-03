# Daily Check scoped 20-request stress — diagnostic-only evidence

Frozen branch `fix/daily-check-encryption-key-init-race-v0.1`, HEAD `f39312e9487a78bc9e785c6dd564a31731c585d2`. Corrected implementation snapshot `8f7781d9399418b66bd8a5bd545fd3a44b14de59d0e008187f196e0ad7505d53`. Local synthetic emulators only. No functional, storage-mode, rate-limit, retry-policy or timeout change; no Manifest/stage/commit/cloud/deploy/migration. Historical DC-AUDIT-001 independently resolved; independent acceptance remains BLOCKED.

## Observed passing 20-request run (fresh round1)

| # / diagnostic label | Client start UTC | First observed UTC | Tx first UTC / instances / callbacks | Candidate completions | Server finish UTC | HTTP / elapsed ms | Timeout |
|---|---|---|---|---:|---|---|---|
| 1 / fresh-1-20-1 | 2026-09-28T07:23:27.149Z | 2026-09-28T07:23:27.170Z | 2026-09-28T07:23:43.598Z / 1 / 1 | 1 | 2026-09-28T07:23:43.631Z | 200 / 16477 | NO |
| 2 / fresh-1-20-2 | 2026-09-28T07:23:27.150Z | 2026-09-28T07:23:27.195Z | 2026-09-28T07:23:43.557Z / 1 / 1 | 1 | 2026-09-28T07:23:43.610Z | 200 / 16456 | NO |
| 3 / fresh-1-20-3 | 2026-09-28T07:23:27.151Z | 2026-09-28T07:23:27.213Z | 2026-09-28T07:23:43.235Z / 1 / 1 | 1 | 2026-09-28T07:23:43.291Z | 200 / 16137 | NO |
| 4 / fresh-1-20-4 | 2026-09-28T07:23:27.151Z | 2026-09-28T07:23:27.228Z | 2026-09-28T07:23:41.632Z / 3 / 3 | 1 | 2026-09-28T07:23:41.859Z | 200 / 14704 | NO |
| 5 / fresh-1-20-5 | 2026-09-28T07:23:27.152Z | 2026-09-28T07:23:27.248Z | 2026-09-28T07:23:42.124Z / 1 / 1 | 1 | 2026-09-28T07:23:42.181Z | 200 / 15024 | NO |
| 6 / fresh-1-20-6 | 2026-09-28T07:23:27.153Z | 2026-09-28T07:23:27.271Z | 2026-09-28T07:23:42.038Z / 1 / 1 | 1 | 2026-09-28T07:23:42.057Z | 200 / 14900 | NO |
| 7 / fresh-1-20-7 | 2026-09-28T07:23:27.153Z | 2026-09-28T07:23:27.294Z | 2026-09-28T07:23:41.985Z / 1 / 1 | 1 | 2026-09-28T07:23:42.021Z | 200 / 14863 | NO |
| 8 / fresh-1-20-8 | 2026-09-28T07:23:27.154Z | 2026-09-28T07:23:27.315Z | 2026-09-28T07:23:43.767Z / 1 / 1 | 1 | 2026-09-28T07:23:43.803Z | 200 / 16645 | NO |
| 9 / fresh-1-20-9 | 2026-09-28T07:23:27.155Z | 2026-09-28T07:23:27.333Z | 2026-09-28T07:23:42.496Z / 1 / 1 | 1 | 2026-09-28T07:23:42.545Z | 200 / 15385 | NO |
| 10 / fresh-1-20-10 | 2026-09-28T07:23:27.155Z | 2026-09-28T07:23:27.359Z | 2026-09-28T07:23:42.328Z / 1 / 1 | 1 | 2026-09-28T07:23:42.370Z | 200 / 15212 | NO |
| 11 / fresh-1-20-11 | 2026-09-28T07:23:27.155Z | 2026-09-28T07:23:27.383Z | 2026-09-28T07:23:41.792Z / 3 / 3 | 1 | 2026-09-28T07:23:42.004Z | 200 / 14844 | NO |
| 12 / fresh-1-20-12 | 2026-09-28T07:23:27.155Z | 2026-09-28T07:23:27.411Z | 2026-09-28T07:23:42.967Z / 1 / 1 | 1 | 2026-09-28T07:23:42.995Z | 200 / 15837 | NO |
| 13 / fresh-1-20-13 | 2026-09-28T07:23:27.155Z | 2026-09-28T07:23:27.431Z | 2026-09-28T07:23:42.184Z / 1 / 1 | 1 | 2026-09-28T07:23:42.253Z | 200 / 15093 | NO |
| 14 / fresh-1-20-14 | 2026-09-28T07:23:27.156Z | 2026-09-28T07:23:27.454Z | 2026-09-28T07:23:42.775Z / 1 / 1 | 1 | 2026-09-28T07:23:42.826Z | 200 / 15665 | NO |
| 15 / fresh-1-20-15 | 2026-09-28T07:23:27.156Z | 2026-09-28T07:23:27.480Z | 2026-09-28T07:23:42.549Z / 1 / 1 | 1 | 2026-09-28T07:23:42.623Z | 200 / 15462 | NO |
| 16 / fresh-1-20-16 | 2026-09-28T07:23:27.156Z | 2026-09-28T07:23:27.503Z | 2026-09-28T07:23:42.748Z / 1 / 1 | 1 | 2026-09-28T07:23:42.775Z | 200 / 15615 | NO |
| 17 / fresh-1-20-17 | 2026-09-28T07:23:27.156Z | 2026-09-28T07:23:27.525Z | 2026-09-28T07:23:42.319Z / 1 / 1 | 1 | 2026-09-28T07:23:42.379Z | 200 / 15220 | NO |
| 18 / fresh-1-20-18 | 2026-09-28T07:23:27.156Z | 2026-09-28T07:23:27.631Z | 2026-09-28T07:23:42.637Z / 1 / 1 | 1 | 2026-09-28T07:23:42.668Z | 200 / 15507 | NO |
| 19 / fresh-1-20-19 | 2026-09-28T07:23:27.156Z | 2026-09-28T07:23:27.658Z | 2026-09-28T07:23:42.702Z / 1 / 1 | 1 | 2026-09-28T07:23:42.749Z | 200 / 15589 | NO |
| 20 / fresh-1-20-20 | 2026-09-28T07:23:27.157Z | 2026-09-28T07:23:27.688Z | 2026-09-28T07:23:42.973Z / 1 / 1 | 1 | 2026-09-28T07:23:43.003Z | 200 / 15841 | NO |

The label is a synthetic diagnostic correlation ID, not the middleware-generated request_id (success responses do not expose it). The preload observes both proxy and Functions HTTP layers; raw `http_received=536` is not 536 unique submissions. Distinct experiment labels=266 and all 266 have a completed client response. Transaction/candidate events are only instrumented observations. Per-request authoritative result is inferred from successful response identity and run-level final query, not an independently logged per-request commit ID.

Historical failing two runs cannot be reconstructed into ordinal timelines: original test did not label requests, Promise.all aborted, and middleware logs only sterile error metadata. Failure is retained as BLOCKED rather than silently replaced with this passing run.

