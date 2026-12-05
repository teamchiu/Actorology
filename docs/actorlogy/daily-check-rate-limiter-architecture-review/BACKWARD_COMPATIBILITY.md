# Existing limiter state and rollout

V1 documents live at `_rate_limits/daily_check_actor_<sha256(scope:authenticatedActorId)[0..40)>` and may contain a live first-request anchor, count≥13 and a lock that extends beyond the one-hour window. Deleting, resetting, or ignoring them can grant extra admissions. No migration or deletion is authorized here.

Transition options:

| Strategy | Risk/disposition |
| --- | --- |
| READ_OLD_WRITE_OLD | Retains the known hot-document failure; cannot be the correction. |
| READ_OLD_WRITE_NEW | A read of old count/lock could seed a V2 budget, but concurrent V1 writers make the snapshot stale; strict mixed-version safety unproved. |
| VERSIONED_NEW_PATH | Prevents schema ambiguity, but ignoring active V1 permits/lock can over-admit. |
| LAZY_TRANSITION after V1 expiry | Conservatively avoids mixing if all old workers are drained; may delay eligible actors and needs a verified propagation barrier. |
| IGNORE_OLD_AFTER_EXPLICIT_CUTOVER | Only possible with Product Owner approval of changed admission semantics and a safe rollout; not authorized. |

Conditional safe direction: server-controlled, default-off V2 mode; no client activation; guarantee all instances use a single authority before cutover; honor active old locks and remaining budget or wait until safe expiry; then begin an unambiguous V2 generation. A mixed V1/V2 writer period could allow two independent 12-permit budgets and is prohibited. A rollback from V2 to V1 also needs a state bridge or safe-stop, not blind reactivation of stale V1 count.

Exact cutover and rollback protocol, old-state retention, and acceptable temporary denial remain **unproven**. No existing documents are touched in this gate.
