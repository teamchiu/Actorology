# Causal matrix

| Mode | Limiter | Authority | Canonical | Observed failure |
| --- | --- | --- | --- | --- |
| A | yes | no | no | 1/5 rounds, 19/100 requests; extra exploratory 18/20 |
| B | no | yes | yes | 0/5 rounds, 0/100 requests |
| C | yes | yes | no | 1/5 rounds, 20/100 requests |
| D | yes | yes | yes | 0/5 control rounds; PRIMARY 19/20 |

A alone reproduces an identical gRPC `10 ABORTED: Transaction lock timeout`; B is healthy and C fails without Canonical. Rate-limiter document contention is causally supported. Authority and Canonical are not required for the observed failure. The full-route scheduling remains variable; the exact historical 7×429/4×500/9×timeout distribution was not reproduced.
