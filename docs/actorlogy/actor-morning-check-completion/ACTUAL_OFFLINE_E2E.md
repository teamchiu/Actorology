# Actual offline evidence and explicit boundary

**REAL_EMULATOR** Edge: sign in to local Auth → enter Morning answers → encrypt
partial → page reload → close/relaunch persistent browser profile → restore
exact answers/step → complete while offline → encrypted completed queue, not
submitted → reconnect → existing queue sends real POST → HTTP 200 → actual
Firestore authoritative record → matching partial and queue removed → Home submitted.
No final response, auth authority or Firestore postcondition is mocked in this path.

Canonical 480 minutes and NO support remain exact; server owns date and production.
Online counterpart records YES + synthetic optional note and displays only request
capture, not delivery/acknowledgement. Each run uses fresh synthetic actors.

`node scripts/daily-check-emulator-run.mjs --morning-browser`:
2 REAL_EMULATOR journeys; separate 6 SYNTHETIC_MOCK browser probes and 1 UI_ONLY
visual probe. A mocked HTTP error is never reported as real backend acceptance.

**Offline cold reload/start = BLOCKED / NOT ACCEPTED.** The diagnostic actually
sets Edge offline and reloads the Vite development page: navigation fails. After
reconnecting the same encrypted partial restores and completes; storage survived,
but app-shell startup did not. No synthetic cached assets or fabricated offline
profile authority were used to hide this boundary.

Release PWA cold-offline startup and approved-profile rehydration are not proven by
this dev-emulator journey. The existing Firebase configuration gates emulator use
out of production builds; no configuration, auth caching, Rules or cloud changes
were made to bypass it. A separately scoped app-shell/offline-auth restoration
correction and actual release-like synthetic validation are required for full
offline-start acceptance.

Thus warm-session offline completion → actual server sync PASS is narrower than
full offline Morning availability. This remaining gap blocks the overall end-to-end
completion verdict; it must not be called a timeout/infrastructure flake.
