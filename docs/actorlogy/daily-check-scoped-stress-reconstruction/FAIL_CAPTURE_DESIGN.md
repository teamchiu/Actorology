# Fail-capture design before reproduction

Preserve the unchanged A/H contract: 20 simultaneous HTTP submissions, 55,000 ms fetch abort, 60,000 ms test/hook timeout, statuses restricted to 200/429, at least one 200, one scoped authoritative and one Canonical candidate with authoritative creation no later than candidate. Endpoint is `http://127.0.0.1:15001/demo-actorology-step2f/asia-northeast3/api/me/daily-check`.

A separate synthetic diagnostic worker will collect per-request ordinal, UTC start/end, elapsed time, status and sterile response code. Before emulator teardown on any 500, timeout, unexpected response or failed postcondition it will query exact scoped and legacy IDs and candidate count, creation timestamps, relevant limiter document, and local process/port health. The parent will continuously tee emulator output to a diagnostic file and finish cleanup only after the worker persists its result. The worker does not disclose credentials, authorization headers, health payload, or exception internals to clients. This wrapper is supplementary; it does not replace or weaken the original test.

If the worker itself cannot preserve postconditions or logs before teardown, that run is invalid and cannot support a root-cause claim. No functional or timeout change is allowed.
