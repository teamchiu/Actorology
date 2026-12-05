# Retry Safety Model

Future authority must permit at most one direct REST POST. An ambiguous response
must be followed by read-only list/get, never an immediate second POST:

- count 1 and exact match: `RECONCILED_SUCCESS`
- count 0: `BLOCK`
- count greater than 1 or mismatch: `BLOCK`

`DIRECT_REST_RETRY_DESIGN_SAFE = YES`

This finding is design evidence and grants no retry authority.
