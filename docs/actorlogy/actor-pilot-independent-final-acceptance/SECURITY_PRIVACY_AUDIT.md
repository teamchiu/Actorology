# Security / privacy independent audit

Actual request order: common middleware → App Check architecture → Firebase Auth/profile → actor approval → requested-production membership → current v1 consent → Morning validation → server KST identity and storage decision → exact-existing read → optional legacy Daily Check limiter → authoritative transaction → Canonical candidate → response. Canonical invocation is confined to successful/reused authority paths. Other growth/health limiter calls remain present; shared `rateLimit.ts` is unchanged.

Server-only Pilot mode is exactly `PILOT_IDEMPOTENT_ONLY`; missing/invalid configuration selects `LEGACY_TRANSACTIONAL`. Payload, capability and storage mode do not select it. Environment activation outside disposable demo emulator processes: 0. Functions options remain 30 seconds / concurrency 20 / maxInstances 20; original client 55-second and test 60-second deadlines unchanged.

Fresh real HTTP negatives: unauthenticated 401; unapproved/non-actor/membership/consent 403; malformed Morning 422. Every fresh rejected identity has authoritative=0, candidate=0. Independent input probes additionally rejected wrong type, fractional numeric, out of range, invalid enum/missing code, invalid support combination, wrong/oversized note, unexpected canonical/answer fields and unapproved body region: eleven 422 results, each downstream 0/0.

One extra audit probe assumed `sleep_quality` mandatory: expected 422 but got 200, authoritative=1/candidate=0. The frozen registry explicitly allows omission; this is an invalid diagnostic expectation, NOT a newly inferred server validation defect. Its exit=1 and raw evidence remain preserved; the probe was not corrected or rerun. Candidate=0 here follows absence of a Canonical submission fixture, not candidate-only behavior.

Current Rules suite: 7 PASS, actual client Rules tests, not Admin SDK authorization claims. No Rules/package/Firebase configuration changes. App Check middleware/provider/client architecture remains unchanged apart from previously explained local emulator ports; no Hosted/Pilot cloud App Check verification was performed or claimed.

Actual cold-browser Cache Storage inspection found static resources only, no API/Auth/Firestore response cache or actor/production identifiers in cached bodies. IndexedDB inspection verified nonextractable AES-GCM key, encrypted partial and completed queue, encrypted bootstrap with only actorUid/productionId/productionLabel/consentVersion/membershipVerified/lastVerifiedAt/schemaVersion. Custom token copies and plaintext Morning/note stores were not added. Firebase SDK authentication persistence is a separate platform store, not proof of zero SDK tokens anywhere.

Six actual browser key tests reconfirmed concurrent first saves, two-page winner, existing-key stability, decrypt-failure preservation and missing-key refusal. DC-AUDIT-001 remains INDEPENDENTLY RESOLVED. Ciphertext/decrypt failure is not automatically deleted or migrated. Actor/production/revision scope guards are preserved.

Reviewed logging exposes safe error codes/IDs, not health answers or support notes. The actual stress 500 public/server log masks the underlying exception. Root cause is UNKNOWN in this acceptance audit; Firestore lock-timeout observations alone do not justify calling the failure infrastructure flake or identifying the exact failing transaction.
