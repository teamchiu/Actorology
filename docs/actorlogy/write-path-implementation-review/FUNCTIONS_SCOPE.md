# Functions Scope

> REVIEW ONLY. IMPLEMENTATION NOT AUTHORIZED. PRODUCTION WRITE NOT AUTHORIZED. DEPLOYMENT NOT AUTHORIZED. MIGRATION NOT AUTHORIZED.

## ADR: EXISTING_ENDPOINT_GATED_EXTENSION

Preserve POST /me/daily-check and its response. Place the candidate call after existing authentication, role, approval, membership and consent checks. Canonical validation and idempotency live in isolated new modules. The coordinator may target only a demo-* Firebase project with FIRESTORE_EMULATOR_HOST present. Legacy tx.create remains authoritative and is never removed or replaced. No new public or internal endpoint is introduced in the first candidate.

| item | value |
| --- | --- |
| authorityGate | functions/src/writePath/serverAuthorityGate.ts |
| acrdcValidation | functions/src/writePath/canonicalValidator.ts |
| idempotencyGate | functions/src/writePath/canonicalIdempotency.ts |
| coordinator | functions/src/writePath/canonicalWriteCoordinator.ts |
| auditEvent | functions/src/writePath/auditEvent.ts |
| legacyCompatibility | Existing functions/src/routes/me.ts tx.create remains unchanged and authoritative. |
