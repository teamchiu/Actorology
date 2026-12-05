# Actual emulator evidence

Classification: **REAL_EMULATOR**; synthetic actors only; project
`demo-actorology-step2f`; local Auth 19099, Firestore 18080, Functions 15001.
Runner builds Functions into a disposable directory, never `functions/lib`, and
does not copy .env files. This is not Hosted App Check, Pilot or production evidence.

Command: `node scripts/daily-check-emulator-run.mjs --morning`.
Final result: **6 PASS / 0 FAIL**.

Real HTTP + real emulator auth/profile/consent + authoritative persistence verifies:

- canonical values retained, forged local date ignored, exact actor/production/KST identity;
- returned metrics contain only date/version, not invented legacy health outputs;
- first authoritative document precedes the one explicit emulator Canonical candidate;
- idempotent retry returns existing without a second authoritative record;
- four malformed-input cases return 422 with zero authoritative/candidate writes;
- old six-answer submission still works; seven Morning envelopes do not inflate
  the legacy baseline sample, while six legacy records remain six samples.

Real Edge online YES-support journey and offline NO-support sync use actual HTTP,
not a mock; stored canonical support/minutes and same-production record are inspected.
No candidate payload is invented by the actor UI; that path is tested explicitly in
the integration fixture only.

Earlier browser attempt: 2 failures from CORS_ORIGIN_DENIED because harness used
unapproved port 5181. Corrected harness to existing permitted 5173, without changing
server CORS/security settings. Not labelled infrastructure flake.
Intermediate expanded run: 7 synthetic boot failures (test injection navigated before
the app's Home redirect) plus an online presentation failure while files were edited
during the live Vite run. Boot now follows the actual Home CTA; final frozen-file run
passed all 9. The presentation failure was not used as acceptance evidence.

Emulator shutdown SIGKILL message occurs after suite completion during CLI shutdown;
it is not a hidden assertion failure. Metadata/outdated-SDK warnings remain recorded;
dependencies and timeouts were not changed.

20-concurrent stress was NOT rerun, fixed or claimed resolved.
