# Exact boundary transitions

Let first charge occur at `t0`, window expiry `W=t0+3,600,000`, first lock after 13th charge at `L=t13+900,000`.

| Event/state | Output | Result |
|---|---|---|
| Request 1/11/12 before W | ADMIT | Count 1/11/12. |
| Request 13 before W | RATE_LIMIT_429 | Count 13, lock until L. |
| Request 14 at time `<L` | RATE_LIMIT_429 | No write, count stays 13. |
| At `L-1 ms` | RATE_LIMIT_429 | Active lock, no extension. |
| At `L` or `L+1 ms`, if `<W` | RATE_LIMIT_429 | Count 14 or higher, new lock from captured time. |
| At `W-1 ms`, lock inactive and count<=12 | ADMIT if nextCount<=12; otherwise 429 + lock | Old anchored window. |
| At `W` or `W+1 ms`, lock inactive | ADMIT | Reset count=1 and windowStart=t. |
| At `W` or later while `lockedUntil>t` | RATE_LIMIT_429 | Old lock checked first, even though window expired. |

For same-timestamp concurrency, each successful serial limiter transaction sees prior commits: first 12 fresh misses admit and 13th rejects; which individual request wins depends on transaction order. Failed transactions can yield 500. Captured-time order and commit order can differ; no code-proven unique global outcome for each named concurrent request exists. This is a remaining architecture blocker, not a model PASS.

Concrete counterexample (`CAPTURED_TIME_COMMIT_ORDER_INVERSION`): start=0,count=12,lock=0. If t=3,600,000 commits first, it resets and admits; a previously captured t=3,599,999 then sees the new start and is also admitted (count=2). In the opposite commit order, t=3,599,999 writes count=13 and a lock to 4,499,999; t=3,600,000 then receives 429. A replacement cannot silently assume timestamp-sorted requests while claiming byte-for-byte current semantics.
