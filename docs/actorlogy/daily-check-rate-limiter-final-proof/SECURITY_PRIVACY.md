# Operational privacy and server authority

Allowed model metadata: pseudonymous actor namespace, serverAttemptId, generation/cycle/slot, timestamps, policy version. No answers, fatigue, pain, mental state, body regions, comments or notes. No production ID in admission identity. Actor B's model generation and permit map are disjoint from actor A's, even using identical attempt tokens as an isolation test.

Client cannot supply attempt ID as authority, attemptTime, slot, generation, lock or version. Production must generate an adequately random per-invocation identity; existing middleware `res.locals.requestId = randomUUID()` at `functions/src/middleware.ts:71` is a candidate source. A new HTTP retry gets a new ID. Deterministic model IDs are synthetic fixture labels, not a proposed production ID generator.

Client direct-write access must remain denied. Physical paths are not frozen; a future authorization must prove existing Rules' deny boundary for the selected namespace before integration. No Rules expansion, role expansion, App Check change or real actor data access is performed here.
