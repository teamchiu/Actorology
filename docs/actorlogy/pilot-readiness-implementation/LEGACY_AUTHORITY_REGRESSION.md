# Legacy Authority Regression

The endpoint and canonical coordinator were not modified. The invariant remains:

Authentication → Approval/Membership → Consent → Legacy Validation → Legacy Transaction Success → Canonical Candidate.

Step 2F official Emulator regression passed 38/38 on confirmatory execution, including EWAA-001, idempotency, negative authority and `CANDIDATE_ONLY` protections. The first run had two Emulator socket/function timeouts and passed 36/38; the same unchanged suite immediately passed 38/38 on rerun. No historical test or timeout was weakened.
