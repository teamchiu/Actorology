# Known 30-second Functions deadline signature

Under explicit local-only `DEADLINE` mode, a synthetic authenticated request with `{}` body waited 35 seconds in the same emulated route, before Firestore or health processing. Configured timeout stayed 30 seconds. Emulator log: `Your function timed out after ~30s`, followed by `Request to function failed: Error: socket hang up`. Client observed HTTP 500 after 35,860ms with no JSON `error_code`, no application request ID, and no application error-handler capture. No Firestore records were written.

This is an empirical local emulator signature, not a Production guarantee. Evidence: `deadline-2026-09-29T12-58-25-619Z.*`.
