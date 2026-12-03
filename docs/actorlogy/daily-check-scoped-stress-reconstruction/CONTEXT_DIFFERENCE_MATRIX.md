# Historical versus clean context

| Variable | Historical blocked audit | Later clean diagnostic | Confidence | Potential causality |
| --- | --- | --- | --- | --- |
| Scoped outcome | A/H failed 2/2 | Original A/H passed 1/1; instrumented stress passed | CONFIRMED | Outcome, not explanation |
| Preceding compat/rolling/browser | All invoked after scoped | Not run before original scoped | CONFIRMED | No supported role in historical failure |
| Nearby Rules/Auth/unit work | Rules and Auth probe near first/retry; full unit near retry | No such concurrent work documented | CONFIRMED invocation; overlap UNKNOWN | Possible contention, unproven |
| Emulator process/data reuse | Separate runner invocations with disposable temp dirs | Separate original and instrumented sessions | CONFIRMED runner structure; PID reuse UNKNOWN | Unproven |
| Port cleanliness | Not fully recorded | Explicit free-port checks in diagnostic | CONFIRMED | Possible, unproven |
| Output handling | Original `spawnSync` inherited stdio | Original suite same; instrumented parent drained pipes | CONFIRMED | Unproven |
| Historical HTTP 500 | Observed without ordinal or server exception | Intentional corrupt-record 500 distinguished; no stress 500 | CONFIRMED | Unattributed |

No difference in this table is assigned a causal verdict.
