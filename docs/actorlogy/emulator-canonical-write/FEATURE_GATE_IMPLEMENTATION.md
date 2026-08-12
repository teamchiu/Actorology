# Feature gate implementation

`canonicalWriteEnabled` is server-owned and true only when `ACTOROLOGY_CANONICAL_WRITE_ENABLED=true` is supplied by an explicit local test command. `dualWriteEnabled`, `canonicalReadEnabled`, and `productionCanonicalWriteEnabled` are hard-coded false. No client input, query, header, or storage value can enable them.

EMULATOR ONLY · FEATURE DEFAULT OFF · LEGACY AUTHORITY UNCHANGED · PRODUCTION WRITE NOT AUTHORIZED · MIGRATION NOT AUTHORIZED · BACKFILL NOT AUTHORIZED · DEPLOYMENT NOT AUTHORIZED · BODY REGION ANSWERED BLOCKED · SUPPORT DEFERRED
