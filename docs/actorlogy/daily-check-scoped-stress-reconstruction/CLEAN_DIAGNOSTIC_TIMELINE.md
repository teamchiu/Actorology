# Later clean diagnostic timeline

Source: `docs/actorlogy/daily-check-scoped-stress-diagnostic/FINAL_STRESS_DIAGNOSTIC.md` and corresponding artifact.

An initial sandbox attempt failed at Firebase CLI configstore initialization (`EPERM`) before HTTP requests. The approved unsandboxed rerun completed the unchanged original scoped suite 14/14, including A/H. Its two logged HTTP 500s were intentional corrupt-record tests, not A/H. A later separate disposable emulator session ran five fresh 20-request, two existing-record, fourteen concurrency-ramp experiments and direct transaction stress; 266/266 instrumented requests completed. No scoped stress 500/timeout was reproduced.

The original-suite invocation used its own disposable emulator. The instrumented diagnostic invocation used a different fresh disposable emulator. No evidence proves shared Java, Functions or Firestore state across them. The latter parent continuously drained stdout/stderr pipes into a string and persisted redacted logs after child close; the original runner inherited stdio. No full unit/Auth-probe workload concurrent with the clean original suite is documented.
