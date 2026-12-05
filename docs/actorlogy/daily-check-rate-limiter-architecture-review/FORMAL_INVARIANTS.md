# Required formal invariants for a future selected design

These are acceptance obligations, **not** claims that the unselected permit-slot candidate passes.

| ID | Machine-checkable property / oracle | Current design status |
| --- | --- | --- |
| RL-INV-01 | For each authenticated actor and V1 first-request-anchored window, successful fresh-miss admissions ≤12, and no admission while applicable lock is active. | candidate single-generation cap plausible; cross-generation/lock unproved |
| RL-INV-02 | A policy-rejected limiter attempt creates zero authoritative Daily Check records. | route order currently supports; future regression required |
| RL-INV-03 | Approved 20-way fresh synthetic actor concurrency has 0 contention 500 and 0 timeout across ≥10 runs. | untested candidate |
| RL-INV-04 | Actor A's writes cannot consume, lock, reset, or read actor B's permits. | require server UID-derived path, emulator denial tests |
| RL-INV-05 | Client fields cannot choose limiter mode, actor key, slot authority, window or lock state. | server-owned design required |
| RL-INV-06 | Exact existing authoritative actor/production/KST-date record returns idempotently before limiter and does not charge. | preserve route precheck; concurrency race disposition open |
| RL-INV-07 | Limiter documents/logs contain zero health payload, answers, comments, body details or credentials. | schema and log allowlist required |
| RL-INV-08 | If limiter denies or fails, Canonical candidate count cannot increase before accepted authoritative success. | ordering test required |
| RL-INV-09 | If a stable logical request identity is approved, retry of the same bound request consumes at most one permit; reuse across different actor/project/date/request cannot bypass charge. | no stable ordinary-request key; OPEN |
| RL-INV-10 | Lockout and window transitions are deterministic under an approved server-authoritative time/linearization model, including late lock crossing hour. | policy/clock decision OPEN |

Additional safety obligations: no V1+V2 double budget during rollout; no permanent permit leak after unknown outcome; no infinite retry; real backend failure remains sanitized 5xx rather than false 429; no Production data or cloud mutation during local test. Formal model should enumerate at least 0, 11, 12, 13 admissions; lock-before-window transition; lost-response states; and two-instance interleavings before any implementation approval.
