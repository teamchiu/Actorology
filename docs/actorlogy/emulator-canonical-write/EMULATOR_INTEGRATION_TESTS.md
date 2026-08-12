# Emulator integration tests

`npm run emulator-write:test` builds Functions, explicitly enables the local server flag, and runs Auth, Functions, and Firestore emulators under `demo-actorology-step2f`. The suite covers EM-01 through EM-25 plus six unit/supplemental assertions: authority, consent, strict validation, feature OFF, non-emulator/production refusal, idempotency retries and races, client-read absence, body/support gates, payload size, legacy response, audit privacy, and composite exclusion. Synthetic IDs and `.invalid` email addresses only are used.

Last execution: 31/31 PASS on 2026-08-12 KST. Browser E2E was not run because no Actor or Staff UI changed; HTTP/Functions + Firestore integration is the acceptance layer.

## Acceptance scope gate

`npm run write-review:check-drift` preserves the Step 2E review invariant that runtime diff must be zero. After the separately authorized Step 2F implementation introduced the approved Functions runtime diff, that historical check has the expected disposition `NOT_APPLICABLE_AFTER_AUTHORIZED_IMPLEMENTATION`; it is still executed and is not modified or treated as a Step 2F pass condition.

`npm run emulator-write:check-scope` is the Step 2F implementation-scope gate. From baseline `a3676cc`, it validates the AWPIR implementation matrix and candidate allowlist against HUMAN-APPROVAL-014, permits only the approved route extension and `functions/src/writePath/**` modules, pins the accepted Step 2F behavior, and requires zero Actor/Staff UI, Rules, Firebase configuration, frozen-source, production-allowlist, migration, and backfill expansion.

EMULATOR ONLY · FEATURE DEFAULT OFF · LEGACY AUTHORITY UNCHANGED · PRODUCTION WRITE NOT AUTHORIZED · MIGRATION NOT AUTHORIZED · BACKFILL NOT AUTHORIZED · DEPLOYMENT NOT AUTHORIZED · BODY REGION ANSWERED BLOCKED · SUPPORT DEFERRED
