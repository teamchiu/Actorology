# Lock/window crossover truth table

`W=start+60m`, `L=lockedUntil`, request captured time `t`. Lock active iff `L>t`; window expired iff `t>=W`.

| Lock | Window | V1 result for fresh miss |
|---|---|---|
| Active | Active | 429, no write. |
| Expired/inactive | Active | Increment count; if >12, 429 and lock from t; otherwise admit. |
| Active | Expired | 429, no window reset; surprising but code-explicit. |
| Expired/inactive | Expired | Reset windowStart=t, count=1, lock=0, admit. |

At equality `t=L`, lock is expired; at equality `t=W`, window is expired. Both flags are evaluated using per-invocation captured `Date.now()`, not a global commit timestamp. A V2 permit generation that resets on W regardless of L violates V1.
