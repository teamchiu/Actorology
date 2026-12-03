# Actual independent E2E evidence

All runs used synthetic identities and disposable local demo emulators. Existing source test assertions, worker/retry settings and deadlines were unchanged. Output-only temporary copies preserved earlier screenshot/reporter files. No real actor or cloud data was accessed.

| Current suite | Result | Evidence class |
| --- | --- | --- |
| cold-offline built PWA | 17 PASS, retries 0 | 5 REAL_BROWSER_REAL_EMULATOR; 8 REAL_BROWSER_OFFLINE_LOCAL; 4 SYNTHETIC_MOCK |
| Morning browser | 9 PASS, retries 0 | 2 REAL_BROWSER_REAL_EMULATOR; 6 SYNTHETIC_MOCK; 1 UI_ONLY |
| key initialization browser | 6 PASS, retries 0 | actual browser crypto/IndexedDB, no server acceptance claim |

Cold positives cover prior approved online context, closed persistent browser process, offline-before-navigation restart, shell/Home/Morning start, partial reload/restart, encrypted pending restart, fresh authorization and actual HTTP synchronization. Revoked membership/consent preflight prevents POST; encrypted partial/queue retained. 429/503/500/mismatch cases are explicitly mocked and never presented as actual backend error reproduction.

Morning real cases independently cover support YES online and support NO offline/reconnect, partial reload, exact authoritative record and final Home completed state. Vite-dev cold reload is intentionally expected to fail in that older suite; it is not a built-PWA cold-start PASS. Built-PWA cold behavior is established by the separate 17-case suite.

Mobile 360/390/393/430 checks cover selected states; screenshots at 390 independently reviewed (support selection/body dictionary notice/optional note and reachable actions). Full four-width/every-state clipping, focus, error and CTA matrix is incomplete. Real physical device, human ≤30-second completion and assistive-technology certification are NOT established.

Strict empty-profile offline-first requirement and delayed queued-day rollover acceptance remain incomplete, as detailed in INTEGRATED_PRODUCT_AUDIT.md. History is code-verified and unit/UI-scoped, not fresh real-emulator History navigation acceptance.

Raw logs, cold browser JSON and relocated screenshots are in the audit artifact directory. Prior `.last-run.json` generated outputs were changed/removed by normal Playwright cleanup; earlier governance evidence/screenshots and functional files stayed unchanged. SKIP is never PASS.
