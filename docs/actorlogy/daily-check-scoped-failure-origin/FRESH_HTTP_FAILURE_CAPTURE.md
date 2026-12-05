# Fresh HTTP reproduction status

The pre-gate fresh local failure remains reproducible evidence: 0×200/7×429/4×500/9×55-second timeout, immediate scoped/legacy/candidate 0, limiter count 13 with lock. That run lacked internal-error/stage instrumentation.

Seven new instrumented clean-emulator sessions, each 20 simultaneous synthetic fresh submissions with unchanged 55-second client timeout, all passed: four sessions 12×200/8×429; three sessions 20×200/0×429. Across 140 instrumented requests: **0 HTTP 500 and 0 client timeout**; each session had one authority and one candidate both immediately and after ten seconds. The maximum observed request latency among these runs was 26,963 ms. One of the seven ran alongside the local full unit suite (397 passed, 66 skipped), but precise overlap at request time is not asserted from command start alone.

Consequently no **new** failing fresh run was captured with stage instrumentation. The first real internal stress 500 remains unavailable. This is NOT a stability acceptance or a reversal of the blocked independent audit.
