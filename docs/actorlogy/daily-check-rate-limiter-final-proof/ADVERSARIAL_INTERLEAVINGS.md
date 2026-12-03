# Adversarial execution inventory

| Case | Result |
|---|---|
| 20/100 simultaneous missing-generation observations | One atomic generation/first-permit winner; 19/99 conflicts converge at same attemptTime |
| 20/100 interleaved slot claims | Exactly 12 owned admissions; remaining quota/lock rejections |
| Hash-collision probe starts | All slots reachable; cap survives; no service-latency guarantee |
| Threshold discovery / multiple lock contenders | Ideal same-cycle oracle converges at same time; concrete lifecycle arbitration absent |
| Same-invocation lost ACK/read-back | At most one owned slot |
| New HTTP retry before authority | May consume a second permit with a new server attempt ID |
| Process death after authority | Existing exact authority bypasses limiter |
| Reordered first-generation timestamps | FAIL: loser is before winning anchor |
| Reordered rollover timestamps | FAIL: earlier eligible captured time is before later winning successor anchor |
| Cached old-generation claim | Missing fence; old immutable context can still be used after successor election |
| Late old lock versus rollover | FAIL: independent creates disagree about old lock precedence |

Rare-lifecycle mutual exclusion, historical-attempt handling and capture/linearization point must be proved without changing the frozen time. A serial in-memory lifecycle oracle cannot stand in for a multi-call Firestore protocol. No protocol-wide adversarial PASS.
