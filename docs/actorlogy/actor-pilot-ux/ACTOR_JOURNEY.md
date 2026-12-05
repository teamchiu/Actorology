# Actor journey and pre-edit gap audit

Authority: Product Owner Actor Pilot UX/UI Productization Sprint attachment, 2026-09-30. Local frontend and synthetic browser tests only. No deployment, commit, Manifest, backend, identity or storage-protocol changes.

Baseline: `fix/daily-check-encryption-key-init-race-v0.1`, HEAD `f39312e9487a78bc9e785c6dd564a31731c585d2`. Existing dirty work preserved; 267 backend/shared/service/store/utility/config files hash-pinned.

| Surface | Verified gap | Boundary |
| --- | --- | --- |
| Home | Legacy answers displayed immediately; failed reads treated as empty | Status-first scoped home, loading/failure/pending presentation |
| Canonical questions | Server normalizeDailyAnswers requires perceivedRecovery, fatigue, mentalTension, energyLevel, sceneDemand and focusArea; returns only legacy fields | Cannot silently map Morning answers; separate versioned backend authority required |
| Body | AQD approvedRegionCodes empty, answeredResponseAuthorized false | No invented region choices |
| Support | Canonical support fields discarded by legacy normalizer | No simulated delivery or confirmation |
| Offline draft | useCheckinDraftStore volatile; encrypted queue holds completed submissions | Partial-draft reload needs separate storage authority |
| Completion | Identity validator connected; 409 alone currently marks complete | Never infer completion from an error |
| History | Existing actor/production query returns up to 28 metrics, requiring finite readiness internally | Dates/status only; not a complete archive |

Safe implementation: scoped home → existing connected check flow → verified completion or device-pending → recent dates. Full canonical Morning/support/reload journey remains BLOCKED. No runtime schema, queue semantics or backend correction is authorized here.
