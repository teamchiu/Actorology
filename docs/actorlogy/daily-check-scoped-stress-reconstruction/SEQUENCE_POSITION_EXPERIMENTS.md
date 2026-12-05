# Sequence-position experiments

Session A (clean disposable emulator, diagnostic reproduction of A/H): FAIL on first valid iteration. Twenty requests: 0×200, 7×429, 4×500, 9×55-second timeout. The diagnostic wrapper sent one extra `x-diagnostic-request` header only in the later trace run; it did not alter the production test, runtime, policy or timeouts. An earlier attempted Session A was invalid because the new diagnostic worker raised `ReferenceError: uid is not defined` after requests, before recording an iteration. It is excluded from functional results; the diagnostic-only script was corrected.

Targeted fresh traced session after failure: PASS, 12×200/8×429, maximum 46,315 ms. This was a distinct session and is not a historical root-cause resolution.

Sessions B–H: NOT RUN. Fail-stop was triggered by Session A; continuing sequence/soak could obscure failure evidence. Historical compat/rolling/browser suites occurred after the two historical scoped failures, so they cannot explain the preceding failures. Exact historical overlap with nearby Rules/Auth/unit work remains UNKNOWN.
