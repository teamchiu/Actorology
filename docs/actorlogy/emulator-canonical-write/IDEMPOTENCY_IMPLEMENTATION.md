# Idempotency implementation

The scope is authenticated actor, verified project, production day, questionnaire version, and idempotency key. Its SHA-256 document ID is non-reversible for normal operational use. A transaction creates both candidate and idempotency documents. Same logical content returns `SAME_LOGICAL_SUBMISSION`; changed content returns `IDEMPOTENCY_CONFLICT`; actor/project scopes remain isolated. Replacement and revision are not implemented.

EMULATOR ONLY · FEATURE DEFAULT OFF · LEGACY AUTHORITY UNCHANGED · PRODUCTION WRITE NOT AUTHORIZED · MIGRATION NOT AUTHORIZED · BACKFILL NOT AUTHORIZED · DEPLOYMENT NOT AUTHORIZED · BODY REGION ANSWERED BLOCKED · SUPPORT DEFERRED
