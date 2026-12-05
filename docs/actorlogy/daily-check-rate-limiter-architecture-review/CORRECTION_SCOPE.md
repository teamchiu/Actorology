# Future correction scope and authorization boundary

If a later approved design passes, likely narrow implementation surface: `functions/src/rateLimit.ts` or a new server-only limiter module; focused direct limiter unit/model tests; Daily Check emulator concurrency integration tests; audit evidence. `functions/src/routes/me.ts` should change only if needed to call a server-owned limiter interface without changing existing authority/Candidate ordering, approval/membership/consent checks, server KST date or response identity. No new Rules direct access or client bypass.

Changes to Daily Check identity, storage modes, Canonical contract, App Check, encryption queue, growth mission, frontend response identity, Firestore Rules, Firebase config, dependency versions, timeoutSeconds/concurrency/maxInstances, or production data are **architecture expansion** and require separate authority. No production cloud mutation or migration in a future local implementation gate.

This design gate creates review documents and a local artifact only. Functional runtime, Rules, Manifest, package/env and generated files remain frozen. Stage, commit, push, PR, merge and deploy are prohibited. Data class is synthetic/local and repository code only; no real actor records or credentials.
