# Emulator write overview

Step 2F adds a non-authoritative candidate branch to the existing daily-check endpoint. It derives authority on the server, validates the frozen ACRDC/AMR pair, resolves five-element idempotency, and writes only to emulator-prefixed collections. No read path, migration, backfill, replacement, revision, or production collection is introduced.

EMULATOR ONLY · FEATURE DEFAULT OFF · LEGACY AUTHORITY UNCHANGED · PRODUCTION WRITE NOT AUTHORIZED · MIGRATION NOT AUTHORIZED · BACKFILL NOT AUTHORIZED · DEPLOYMENT NOT AUTHORIZED · BODY REGION ANSWERED BLOCKED · SUPPORT DEFERRED
