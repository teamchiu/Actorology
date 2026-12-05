# Mode A: actual HTTP + limiter only

Temporary compiled route returns diagnostic success immediately after real `assertRateLimit`; it keeps real auth, approval, membership, consent, exact-existing miss and limiter. It cannot enter authoritative or Canonical paths.

Five fresh 20-request rounds: (200/429/500/timeout) = `1/0/19/0`, then four times `12/8/0/0`. A preceding exploratory A round was `2/0/18/0`. First failure had `10 ABORTED: Transaction lock timeout` with application request ID `a8870083-061e-460e-b947-aee3cfdd8ca9`. Because limiter is the only transaction in this mode, the failing transaction is localized to limiter contention. First failing round postconditions at immediate, +5, +15, +30 seconds: authoritative 0, Canonical 0, limiter count 1 / no lock.

Evidence: `a-2026-09-29T12-28-30-482Z.*`; extra first A evidence: `a-2026-09-29T12-26-31-255Z.*`.
