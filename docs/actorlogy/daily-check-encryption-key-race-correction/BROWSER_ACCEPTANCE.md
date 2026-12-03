# Actual browser acceptance
Command: node node_modules/@playwright/test/cli.js test --config playwright.daily-check-key-race.config.mjs
Actual installed msedge, headless, isolated contexts/local origin, workers 1, retries 0. Final run: 6 PASS, 0 FAIL (16.1s). An earlier run also passed 6; final run followed the TypeScript constructor syntax correction.
Coverage: two first saves; 20 first saves; deterministic two-page first initialization; existing-key concurrency; forced decrypt failure; missing key. Repeated first-init scenarios include reload recovery and plaintext sentinel scans. Only counts/sterile codes escape probes; raw keys and health payloads are not recorded.
Existing application offline browser command: node scripts/daily-check-emulator-run.mjs --browser. 1 PASS (native Edge): offline submit/reload/restore/delayed sync, 429/503, response mismatch, mixed lookup.
The standalone storage harness complements, not replaces, the application browser regression. Vitest deliberately SKIPs its browser-only wrapper; that SKIP is not a browser PASS.
