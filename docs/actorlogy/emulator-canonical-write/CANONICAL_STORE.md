# Canonical store

Admin SDK writes are confined to `__emulator_canonical_daily_checks/{opaqueServerRecordId}` and `__emulator_canonical_idempotency/{scopedHash}`. IDs, authenticated actor, verified project, received time, and verification evidence are server-derived. No production schema or Firestore Rules change exists, and there is no direct client read path.

EMULATOR ONLY · FEATURE DEFAULT OFF · LEGACY AUTHORITY UNCHANGED · PRODUCTION WRITE NOT AUTHORIZED · MIGRATION NOT AUTHORIZED · BACKFILL NOT AUTHORIZED · DEPLOYMENT NOT AUTHORIZED · BODY REGION ANSWERED BLOCKED · SUPPORT DEFERRED
