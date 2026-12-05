# Existing-record HTTP controls

In the valid controls session, a pre-created exact scoped synthetic authoritative record was used for each condition:

| Request payload | Responses | Median | Max | Authority | Candidate | Limiter |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| No Canonical payload | 20×200 | 37,120 ms | 38,109 ms | 1 | 0 | absent |
| With Canonical payload | 20×200 | 4,117 ms | 4,546 ms | 1 | 1 | absent |

The no-Canonical control ran first in the same session and incurred cold Functions startup; the second condition benefited from a warmer emulator, so the latency difference is **not attributable to the payload alone**. Both confirm exact existing-record reuse before limiter in this valid run. A preceding exploratory session with an invalid direct-control setup had 20 client timeouts on the Canonical existing path; its server trace showed late responses and `10 ABORTED: Transaction lock timeout` during Canonical candidate contention. This is preserved as exploratory, not merged into the valid control or the earlier fresh failure.
