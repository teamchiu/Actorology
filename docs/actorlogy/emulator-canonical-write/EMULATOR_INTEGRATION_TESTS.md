# Emulator integration tests

`npm run emulator-write:test` builds Functions, explicitly enables the local server flag, and runs Auth, Functions, and Firestore emulators under `demo-actorology-step2f`. The suite covers EM-01 through EM-25 plus six unit/supplemental assertions: authority, consent, strict validation, feature OFF, non-emulator/production refusal, idempotency retries and races, client-read absence, body/support gates, payload size, legacy response, audit privacy, and composite exclusion. Synthetic IDs and `.invalid` email addresses only are used.

Last execution: 31/31 PASS on 2026-08-12 KST. Browser E2E was not run because no Actor or Staff UI changed; HTTP/Functions + Firestore integration is the acceptance layer.

EMULATOR ONLY · FEATURE DEFAULT OFF · LEGACY AUTHORITY UNCHANGED · PRODUCTION WRITE NOT AUTHORIZED · MIGRATION NOT AUTHORIZED · BACKFILL NOT AUTHORIZED · DEPLOYMENT NOT AUTHORIZED · BODY REGION ANSWERED BLOCKED · SUPPORT DEFERRED
