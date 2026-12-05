# Independent stress and data integrity

Command: existing `scripts/pilot-daily-check-rate-limit-run.mjs` source executed through an output-only temporary copy; `SCOPED_DC2`, server Pilot limiter mode, demo project, original tests/deadlines/runtime options. Fresh current run result: **21 PASS / 1 FAIL**, exit 1. No retry-to-PASS or correction.

| Clean identity run | HTTP 200 | HTTP 500 | Timeout | Authority | Candidate | Candidate-only |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| 1 | 20 | 0 | 0 | 1 | 1 | false |
| 2 | 1 | 19 | 0 | 1 | 1 | false |
| 3 | 20 | 0 | 0 | 1 | 1 | false |
| 4 | 20 | 0 | 0 | 1 | 1 | false |
| 5 | 20 | 0 | 0 | 1 | 1 | false |
| 6 | 20 | 0 | 0 | 1 | 1 | false |
| 7 | 20 | 0 | 0 | 1 | 1 | false |
| 8 | 20 | 0 | 0 | 1 | 1 | false |
| 9 | 20 | 0 | 0 | 1 | 1 | false |
| 10 | 20 | 0 | 0 | 1 | 1 | false |
| Total | 181 | 19 | 0 | 1 each | 1 each | 0 |

The failing assertion is `assertSuccess` in `tests/pilot-daily-check-rate-limit.integration.test.ts` requiring every response status=200 for “20 concurrent clean identity run 2”. Machine-readable error code=500; public message=INTERNAL_SERVER_ERROR. Failed request ordinals: all except 18. Error elapsed range: 16,072–20,999 ms. Ordinal 18 returned 200 at 21,075 ms. Full per-request timings and outcomes: `scoped_dc2-emulator.json`; corresponding privacy-safe server error request IDs/logs: `scoped_dc2-emulator.log`. No health payload exposure is needed to establish failure.

Underlying stack is hidden by the error handler. Original Firestore debug log showed transaction-lock-timeout observations when inspected, but was overwritten by a later emulator invocation before a dedicated stress copy. `firestore-observed.log` starts at 09:55:28 and belongs to the cold suite, NOT this stress origin proof. This evidence-capture limitation is explicit. Do not infer exact transaction origin, cloud behavior or infrastructure flake. Root cause: UNKNOWN / separate diagnostic required.

100-way robustness: 100×200, 500=0, timeout=0, authoritative=1, candidate=1, candidate-only=false; invariants PASS. Twenty different actors independently isolated; each 1/1 with matching identity. Different productions in scoped mode: 2/2, original A record unchanged. Every positive summary reports authoritative timestamp ≤ candidate timestamp. Security negatives have 0/0.

Data count/immutability/ordering invariants passed in the observed runs; **required 20-way safe HTTP convergence acceptance BLOCKED** because 19 actual 500 responses remain. Limiter sentinel checks show bypass was active, no new hot limiter document; this does not identify the residual 500 cause.

Historical 55s client timeout remains UNRESOLVED HISTORICAL CAUSE. Current Pilot acceptance timeout count=0; no timeout reproduced under corrected Pilot mode acceptance. This is separate from the current 19 HTTP 500s and does not rewrite history.
