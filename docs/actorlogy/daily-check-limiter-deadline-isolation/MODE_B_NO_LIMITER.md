# Mode B: actual HTTP without limiter

Temporary compiled branch bypasses only `assertRateLimit` under explicit local diagnostic mode. Real auth, approval, membership, consent, authority transaction and Canonical candidate remain.

Five fresh rounds: all 100 requests returned 200; no 500, timeout, or 429. Every round ended with exactly one scoped authoritative record and one Canonical candidate, zero legacy records, and no limiter document. This does not prove that post-limiter code can never fail; it rules out reproducible post-limiter failure in these runs.

Evidence: `b-2026-09-29T12-31-00-841Z.*`.
