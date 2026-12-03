# Request latency distribution

| Session | 200/429/500/timeout | Min | Median | p95 | Max |
| --- | --- | ---: | ---: | ---: | ---: |
| Failing clean diagnostic | 0/7/4/9 | 47,301 ms | 54,548 ms | 55,022 ms | 55,023 ms |
| Separate trace diagnostic | 12/8/0/0 | 38,584 ms | 40,505 ms | 46,139 ms | 46,315 ms |

These are 20-request sampled distributions, including timeouts in the failed run. The first run's slowest requests reached the unchanged 55,000 ms client abort. No process-age trend can be computed from one iteration per session.
