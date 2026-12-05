# Reconnect acceptance evidence

Three REAL_BROWSER_REAL_EMULATOR success journeys (`cold-new`, `cold-resume`, `cold-pending`) reconnect the same logical actor/production/draft after actual browser restarts. Final HTTP response is not mocked.

Order: refresh Firebase identity token → server-only self-profile/approved actor/membership read → server-only required consent and active production read → existing `/me/window` authoritative KST date → normal `/me/daily-check` POST → shared actor/production/date/metrics.date/questionnaire verifier → revision-matching local ACK → Home submitted.

Each success: exactly one HTTP 200, one authoritative checkin, one emulator-only Canonical candidate, authoritative creation time no later than candidate, zero pending queue rows and zero matching partial rows. The server ignores queued local UX dates for identity; the client additionally checks the fresh server date before accepting the response.

The browser fixture attaches the existing explicit `canonicalSubmission` hook only to the localhost/demo POST, using `route.continue`; it does not fabricate a server response. Normal production Canonical activation is still off/unauthorized. The candidate assertion validates the existing emulator-only ordering boundary, not production Canonical readiness.

Four SYNTHETIC_MOCK response probes (429/503/500/wrong production identity): one attempted response, encrypted pending and partial retained, no completed Home, no authoritative checkins or candidates. A failed response is not an ACK. Reconnect/unlock/manual retry remains bounded; a shared in-flight flush guard prevents overlapping local flushes. No service-worker retry loop was introduced.

Evidence: final `browser-results.json`, `reconnect-completed.png`, and unchanged server/identity/limiter hashes in `local-hash-audit.json`.
