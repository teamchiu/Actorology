# Browser acceptance

Runner: `npx.cmd playwright test --config playwright.actor-pilot.config.ts`. Actual Edge browser, actual application routes; synthetic session/read fixtures and mocked local HTTP transport. External hosts and non-test ports are blocked. This is not Firebase emulator, production, Hosted App Check or real-data acceptance.

Coverage: legacy submission/completion/home/history; 429/422/409/503 failures; response identity mismatch; encrypted pending input on 500; offline completed queue reload; completed home at 360×800, 390×844, 393×852 and 430×932. Four intentional skips cover unimplemented partial-draft reload and canonical support/questionnaire journeys.

Initial harness failed because its broad `/api/` match intercepted a source-module URL. Corrected to an API-path prefix; isolated A/B journey then passed. Initial subsequent run could not start while the preceding runner still owned its port; rerun after stopping that runner. These are recorded test-harness failures, not evidence that backend HTTP contention is an infrastructure flake.

Final counts and visual review are recorded in FINAL_ACTOR_PILOT_UX_REPORT.md. Screenshots are synthetic local evidence only.

One initial full run also failed before submission because the progress indicator advanced before the outgoing animated question left the DOM. The harness now waits for the displayed heading to change rather than clicking the old question. Corrected run produced 12 passing scenario assertions / 4 intentional skips; cleanup stalled and was manually interrupted. Unrestricted identical rerun checks runner termination separately.

Visual review inspected actual home, 360px completed home and device-pending screenshots. Status hierarchy and pending-versus-submitted wording are visible; the existing persistent bottom navigation remains. Dark mode, large text and human usability remain unverified.

Final isolated unchanged run: 12 PASS / 4 intentional SKIP, process exit 0, 1.9m. Prior unrestricted run had an unexpected page reload to login before a response assertion (11 PASS / 1 FAIL / 4 SKIP); a concurrent build was present, but its causation is not established. Final run had no concurrent build or file edits. This is partial frontend acceptance, not full canonical Actor Pilot acceptance.
