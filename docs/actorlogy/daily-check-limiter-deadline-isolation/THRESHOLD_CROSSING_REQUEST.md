# Threshold-crossing request

Three isolated sequential direct probes used the unchanged `assertRateLimit` implementation. Requests 11 and 12 returned allowed. Request 13 returned normal 429 after 45–48ms, with committed count=13 and a future `lockedUntil`; request 14 also returned 429 after 41–45ms without incrementing count. No unusual error at the 12→13 boundary. Direct transaction start/commit timestamps were not individually instrumented; elapsed call time and committed postcondition establish the sequence, while the source transaction callback establishes that the write precedes thrown 429. Do not infer which historical request became a 500 from count=13 alone.

Evidence: `threshold-2026-09-29T12-36-32-779Z.*`.
