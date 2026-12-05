# Rollback and Reconciliation Implementation Scope

> REVIEW ONLY
> IMPLEMENTATION NOT AUTHORIZED
> PRODUCTION WRITE NOT AUTHORIZED
> PRODUCTION PILOT NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> APP CHECK CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

| field | value |
| --- | --- |
| gateDisableMechanismCandidate | Set ACTOROLOGY_CANONICAL_WRITE_ENABLED away from exact true and future hardening gate OFF through authorized server configuration |
| evidenceEventLocation | functions/src/writePath/auditEvent.ts privacy-safe event stream |
| reconciliationStatus | functions/src/writePath/reconciliation.ts CanonicalReconciliationState |
| operatorActionBoundary | Classify and queue evidence for review; no automatic record edit, delete, overwrite, backfill, or migration |
| productOwnerBoundary | Required for any data action, restart, project allowlist, Production activation, or Pilot |
| legacyAuthority | Preserved |
| automaticDataMutation | false |
