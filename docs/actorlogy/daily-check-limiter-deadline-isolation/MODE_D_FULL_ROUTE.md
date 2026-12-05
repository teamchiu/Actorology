# Mode D: full route control

No route behavior patch; normal limiter, authority, Canonical and response path. Five fresh rounds: `20/0/0/0`, `14/6/0/0`, then three times `12/8/0/0` (200/429/500/timeout). All five ended with one scoped authority record and one Canonical candidate. Variation reflects concurrent exact-existing short circuit and limiter ordering; it is not proof of policy drift.

The PRIMARY full-route run did fail `1/0/19/0` with internal Firestore ABORTED. Thus Mode D's five clean rounds do not erase the reproduced failure. Evidence: `d-2026-09-29T12-34-53-282Z.*` and PRIMARY artifact.
