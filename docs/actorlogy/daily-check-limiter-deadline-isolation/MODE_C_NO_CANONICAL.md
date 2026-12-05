# Mode C: limiter + authority, no Canonical

Temporary compiled branch uses real limiter and authoritative transaction, then responds before Canonical. Five fresh rounds: first `0/0/20/0` (200/429/500/timeout); subsequent four each `12/8/0/0`.

First 500: ordinal `C-1-03`, request ID `23b144b2-1e22-4b21-8977-47b6cc3d24e3`, 29,445ms, server error `10 ABORTED: Transaction lock timeout`. Immediate, +5s, +15s, +30s: authority 0, legacy 0, candidate 0, limiter absent. Healthy rounds: authority 1, candidate 0. Mode A also fails without authority, so Mode C does not independently implicate authority.

Evidence: `c-2026-09-29T12-32-19-700Z.*`.
