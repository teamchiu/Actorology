# Deadline budget

HTTP client elapsed times (ms; all outcomes, five prescribed rounds except PRIMARY):

| Mode | Min | Median | p95 | Max | Slowest 200 | 30s minus slowest 200 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A | 157 | 10,279 | 34,471 | 34,971 | 34,971 | -4,971 |
| B | 2,351 | 3,428 | 19,131 | 19,509 | 19,509 | 10,491 |
| C | 2,327 | 7,579 | 33,544 | 34,557 | 11,041 | 18,959 |
| D | 335 | 10,151 | 15,378 | 18,131 | 15,167 | 14,833 |
| PRIMARY | 28,797 | 31,367 | 33,238 | 33,517 | 33,517 | -3,517 |

The last column is **client elapsed proxy**, not measured Functions invocation headroom: it includes client/emulator queueing and connection overhead. Negative values cannot prove an invocation exceeded 30s; some successful responses arrived after 30s client elapsed. Per-request limiter/post-limiter durations were not instrumented to avoid timing perturbation. Prior direct same-actor limiter: median 17.53s/max18.95s; different-actor: median0.45s/max0.54s. These do not predict Production latency.
