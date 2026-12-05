# Frozen candidate error taxonomy

| Evidence | Result |
|---|---|
| Active authoritative lock interval | RATE_LIMIT_LOCKED → 429 |
| Confirmed exhausted eligible generation (all 12 other owners) | RATE_LIMIT_EXCEEDED → 429 with lock protocol |
| Expected generation/permit/lock ALREADY_EXISTS | Converge/read owner; internal protocol event, not 500 |
| UNAVAILABLE, INTERNAL, DEADLINE_EXCEEDED, failed read or unresolved commit | Sanitized 500, no health/credential details; never false 429 |
| ABORTED | Not expected on ordinary create-only permits; server failure, not quota proof |

`PROTOCOL_STALE_ATTEMPT_TIME` in the model is a **rejection witness against the design**, not a new approved runtime error. Healthy pre-election-capture schedules have no valid transition after a later anchor wins. Mapping that dead end to 500 would fail healthy 20/100 requirements; mapping it to 429 without exhausted quota/active lock would be false. It is not infrastructure flakiness.
