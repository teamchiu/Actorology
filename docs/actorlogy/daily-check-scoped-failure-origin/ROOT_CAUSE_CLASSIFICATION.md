# Causal decision

Primary classification: **UNRESOLVED**.

- RATE_LIMITER_CONTENTION: strong component evidence (RL-A median 17.5s vs RL-B 0.45s; many callback retries), but no stage trace of the earlier failing fresh requests and no direct helper error. The required composed/failing-HTTP agreement is not established.
- AUTHORITATIVE_TRANSACTION_CONTENTION: authority-only 20/20 passed with low latency; not established for the earlier failed HTTP run.
- FUNCTION_RUNTIME_TIMEOUT: explicit `timeoutSeconds:30` and observed emulator ~30-second termination are confirmed facts; the 500's precise internal origin and which earlier requests crossed this deadline are not correlated.
- COMPOSED/MULTIPLE_CAUSES: direct composition passed with expected 429 and no 500; interaction under Functions load is unproven.
- EMULATOR_RUNTIME_DEFECT, HARNESS_DEFECT, APPLICATION_LOGIC_DEFECT: none has the required concrete causal evidence. A diagnostic worker setup bug was corrected and excluded, not an original-harness finding.

The earlier proposed partition of “13 accepted” is disproven as an inference: limiter `count=13` includes the threshold-rejecting increment. How many of the 13 non-429 client outcomes passed the limiter in the failed run remains UNKNOWN.
