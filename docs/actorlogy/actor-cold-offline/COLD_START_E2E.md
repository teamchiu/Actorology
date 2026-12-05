# Cold-start acceptance evidence

Command: `node scripts/daily-check-emulator-run.mjs --cold-browser`.
Final result: **17 PASS, 0 FAIL, 0 SKIP, retries=0**, actual Edge persistent profiles, built PWA on `127.0.0.1:5173`, demo-only local Auth/Firestore/Functions emulators.

| Classification | Cases | Result |
|---|---|---|
| REAL_BROWSER_REAL_EMULATOR | cold-new, cold-resume, cold-pending, membership-revoked, consent-revoked | 5 PASS |
| REAL_BROWSER_OFFLINE_LOCAL | corrupt-bootstrap, wrong-actor bootstrap, wrong-actor draft, wrong-production draft, misleading-online-hint, missing-key, shell-update, first-time | 8 PASS |
| SYNTHETIC_MOCK | 429, 503, 500, response identity mismatch | 4 PASS |

Every cold reopen closes the whole persistent browser context, relaunches the same synthetic profile, sets network offline BEFORE opening the Actorlogy page. No warm page is substituted for this step. Core cases load Home and the previously verified production, open/start Morning, restore encrypted answers, complete locally, close again, and cold-restore pending state. `cold-new` also reloads offline after the first partial answer. `cold-resume` begins its exact partial online; `cold-pending` is a separate pending-restoration/sync journey.

Home/error states checked at 360/390/393/430 px: no horizontal overflow, primary controls at least 44 px. Screenshots: `cold-offline-home.png`, `cold-offline-partial.png`, `offline-pending.png`, `reconnect-completed.png` (synthetic data only).

Measured cold Home render 585–1123 ms in the final run; navigation 80–189 ms. Diagnostics on one machine, not a product SLA. JSON annotations: `artifacts/actor-cold-offline/browser-results.json`.

## Update safety

Actual generated worker update: a local test-only 503 injection makes one worker update unavailable (this fault injection is SYNTHETIC_MOCK). The active shell and persisted partial survive offline reload. A real local rebuild changes the shell's synthetic version marker; the browser installs a waiting worker without forcing the actor form to reload. Closing the browser permits normal activation; cold reopen reads version 2 and the exact 8-hour synthetic partial.

## Failures retained in the record

1. First 12-case run: 3 PASS / 9 FAIL. The diagnostic reader opened missing databases, creating an empty bootstrap database before the app could create its store. Corrected the reader to inspect `indexedDB.databases()` without creating missing DBs.
2. Second 12-case run: 4 PASS / 8 FAIL. The pending confirmation heading differed from Home's heading; corrected the test selector, not the UI.
3. First 14-case run: 13 PASS / 1 FAIL. Assumption that Playwright page-offline must reject a worker update was not valid for this browser. Added explicit local static-update 503 injection; did not relax draft/update postconditions.
4. Expanded 16-case run: 16 PASS. Final 17-case run strengthened encrypted-envelope/cache inspection, revocation timing, mobile checks and a separate pending case: 17 PASS.

None of those initial failures is relabeled an infrastructure flake or counted as PASS. No timeout was increased to force acceptance.
