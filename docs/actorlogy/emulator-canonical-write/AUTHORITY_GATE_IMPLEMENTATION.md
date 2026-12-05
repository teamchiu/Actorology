# Authority gate implementation

The endpoint supplies authenticated UID, approved actor profile, verified project membership, verified consent version, and a server timestamp. Client authority claims are never promoted to evidence. A mismatch fails `WRITE_REJECTED_BY_AUTHORITY_GATE` with zero candidate write.

EMULATOR ONLY · FEATURE DEFAULT OFF · LEGACY AUTHORITY UNCHANGED · PRODUCTION WRITE NOT AUTHORIZED · MIGRATION NOT AUTHORIZED · BACKFILL NOT AUTHORIZED · DEPLOYMENT NOT AUTHORIZED · BODY REGION ANSWERED BLOCKED · SUPPORT DEFERRED
