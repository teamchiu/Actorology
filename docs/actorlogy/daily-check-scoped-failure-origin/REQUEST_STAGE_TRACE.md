# Per-request stage evidence

The earlier **failing** fresh 20-request run had no stage probe. The following table faithfully records all client outcomes from `artifacts/daily-check-scoped-stress-reconstruction/sequence-01.json`. A diagnostic header ID was not present in that older run. `UNKNOWN` is not evidence that a stage was skipped.

| Ordinal | HTTP/client result | Auth done | Lookup done | Limiter result | Authoritative tx | Canonical | Server finish |
| ---: | --- | --- | --- | --- | --- | --- | --- |
| 1 | 500, application request ID | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | YES |
| 2 | 500, no application request ID | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 3 | 500, no application request ID | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 4 | 500, no application request ID | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 5 | 55s timeout | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 6 | 55s timeout | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 7 | 429 | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | YES |
| 8 | 55s timeout | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 9 | 429 | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | YES |
| 10 | 55s timeout | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 11 | 429 | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | YES |
| 12 | 429 | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | YES |
| 13 | 429 | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | YES |
| 14 | 429 | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | YES |
| 15 | 55s timeout | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 16 | 55s timeout | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 17 | 55s timeout | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 18 | 55s timeout | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 19 | 55s timeout | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| 20 | 429 | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | YES |

The seven later instrumented fresh runs (20 requests each) all passed. Their JSONL trace files record request IDs, Auth start/done (on runs after disposable compiled instrumentation), approval/membership (one combined profile helper; separately named markers do **not** prove separate checks), consent read, existing lookup, limiter helper/transaction, authority transaction, Canonical coordinator, response start/finish and socket close. No failing fresh run occurred with this trace active. Thus **the requested failing per-request stage table is unavailable**, and the number of failed-run requests reaching authority/candidate cannot be determined.
