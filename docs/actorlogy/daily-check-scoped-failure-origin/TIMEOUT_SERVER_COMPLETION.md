# Client timeout versus server completion

The old failing fresh session had 9 client aborts near 55 seconds. Two prompt pre-teardown postcondition reads found no authority/candidate, but it did not maintain a ten-second delayed observation. For those nine requests, last server stage, eventual server response and post-55-second commit remain UNKNOWN.

In a **different exploratory existing-record HTTP run**, 20 clients timed out near 55 seconds while the trace showed later server `RESPONSE_FINISHED` events (mostly 200) and `SOCKET_CLOSED`; its exact pre-created authority persisted. The trace also recorded Canonical candidate transaction `10 ABORTED: Transaction lock timeout` after retries for some requests. This demonstrates that client abort can precede server completion in this emulator, but does not prove that the earlier fresh 500/timeouts followed the same path.

The standalone diagnostic worker waits an extra bounded 10 seconds for postcondition observation **after** the unchanged client timeout. It does not use the original Vitest 60-second hook or change application timeout semantics.
