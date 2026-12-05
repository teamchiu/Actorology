# Independent Probe Results

All probes used synthetic identities and the demo project `demo-actorology-step2f`. No real or production data was accessed.

## Enabled endpoint probe

`scripts/emulator-write-reaudit-enabled.mjs` used actual Authentication, Functions and Firestore emulators.

- Mutated valid Canonical + invalid Legacy: HTTP 400, Legacy 0, Canonical 0.
- Two invalid requests with the same idempotency key: HTTP 400/400, Legacy 0, Canonical 0.
- Two concurrent invalid Legacy requests: HTTP 400/400, Legacy 0, Canonical 0.
- Invalid Legacy + non-demo requested project: HTTP 400, Legacy 0, Canonical 0.
- Legacy success + Canonical success: HTTP 200, Legacy 1, Canonical 1.
- Legacy success + forced Canonical internal failure: HTTP 200, Legacy 1, Canonical 0.
- Candidate-only scan: 0.

Both success responses exposed only `date`, `existing`, `metrics`, `productionId`, and `success`; no Canonical response field appeared. The forced internal failure emitted a privacy-safe `LEGACY_ONLY_OPERATOR_REVIEW_REQUIRED` event.

## Transaction failure probe

`scripts/emulator-write-reaudit-transaction-failure.mjs` ran the frozen compiled route under an Emulator-only environment and replaced only its in-memory Firestore boundary. It passed valid Legacy input, entered the transaction, staged one `tx.create`, then injected a commit rejection.

Observed: Legacy successful commits 0, Canonical invocations 0, Canonical datastore accesses 0, public response sends 0. The synthetic rejection was forwarded to error handling.

This is an isolated deterministic commit-failure probe, not a claim that the physical Firestore emulator itself failed. Its purpose is exact branch and invocation instrumentation without modifying runtime or existing tests.

## Gate-off probe

`scripts/emulator-write-reaudit-gate-off.mjs` used actual emulators with no server Canonical flag. Body, query, header and cookie activation attempts failed: HTTP 200, Legacy 1, Canonical 0, Legacy public response unchanged.

