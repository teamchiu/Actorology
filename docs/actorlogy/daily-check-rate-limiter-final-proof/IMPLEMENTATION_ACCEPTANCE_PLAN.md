# Future separately authorized implementation acceptance

1. Limiter-only real Firestore emulator, fresh same-actor state: 20 concurrent ×10 clean runs, each 12 admit /8 429 /0 500 /0 timeout.
2. 100-concurrent deterministic emulator stress, several clean runs: each 12/88 and no infrastructure failure if the environment sustains the load; report limitations explicitly.
3. Full Daily Check HTTP: 20 concurrent ×10, 500=0, timeout=0, authoritative=1, Canonical candidate=1, no same-identity dual write. Preserve existing feature gates and Legacy-first ordering.
4. Existing-record 20-concurrent retries; no new permit consumption after exact precheck. New HTTP retry before authority can charge again.
5. Unknown commits, process deaths, generation conflicts, lock conflicts, half-open boundaries, late old-lock/rollover and reversed captured-time schedules. No false 429 or multi-permit invocation.
6. Full unit, lint, browser build, Functions TypeScript, git diff --check, scope/hash/privacy/Rules deny audits and independent acceptance.
7. Separate read-only target-Pilot inventory: live V1 state must be exactly zero; nonzero STOP, no migration. Separate deployment authorization follows local acceptance.

Monitor client timeout recurrence; historical 55s cause stays UNRESOLVED even if corrected runs stop reproducing it. This plan is not an emulator execution or deployment approval.
