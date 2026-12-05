# Exact rate limiter helper controls

Valid run: `controls-2026-09-29T00-41-00-248Z.json`, same `assertRateLimit('daily_check_actor', key, DAILY_CHECK_RATE_LIMIT)` against synthetic Firestore emulator state.

| Control | Calls | Accepted | 429 rejected | Other errors | Median | Max | Final limiter |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| RL-A, same actor/document | 20 | 12 | 8 | 0 | 17,525 ms | 18,953 ms | count 13, lock present |
| RL-B, 20 actors/documents | 20 | 20 | 0 | 0 | 447 ms | 538 ms | independent documents |

Trace recorded 178 callback attempts for 60 rate-limit transactions across RL-A, RL-B and the composed direct control; this is callback retry count, **not HTTP request count**. Same-document contention causes major latency in this local direct control, but no direct limiter error/500. The production helper increments `count` to 13 on the first over-limit transaction and then locks; therefore `count=13` **does not mean 13 requests were accepted**. The earlier failing run's number of accepted limiter calls remains UNKNOWN without its stage trace.

An earlier attempted direct control was INVALID because the diagnostic worker initialized a named app while the imported production helper required Firebase's default app. It returned `app/no-app` and is excluded. The worker was corrected before the valid run; no runtime helper was changed.
