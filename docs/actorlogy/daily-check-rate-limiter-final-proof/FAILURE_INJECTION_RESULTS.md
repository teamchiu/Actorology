# Failure injection results

| Injection | Abstract result |
|---|---|
| Permit committed, ACK lost | Same-slot owner read-back resolves one admission |
| Permit not committed, ACK lost | Retry same slot; one owned permit, not another probe |
| Slot read UNAVAILABLE | Sanitized internal failure; no 429 |
| Generation ALREADY_EXISTS | Observe winning generation, normal convergence event |
| Generation UNAVAILABLE | Internal failure; not an admission/quota conclusion |
| Lock ALREADY_EXISTS | Observe winning immutable cycle |
| Lock UNAVAILABLE | Internal failure; no falsely proved lock/429 |
| Process terminates after permit | Permit remains consumed; new HTTP ID may charge again |
| Process terminates after authority | Exact-authority precheck bypasses limiter, no new permit |

These tests cover named outcome categories in pure synthetic storage abstractions. They do not prove unresolved generation/lock predecessor IDs, delayed remote commits at lifecycle transitions, process restart ownership persistence, or real Firestore service errors. The fixed-generation cap holds; healthy protocol dead ends from timing are separate selection failures and are not reclassified as infrastructure flake.
