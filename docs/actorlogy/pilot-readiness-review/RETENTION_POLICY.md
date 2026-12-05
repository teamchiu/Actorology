# Retention Policy

> Status: PILOT_READINESS_GAP_CLOSURE_REVIEW · APRR-0.1-DRAFT · REVIEW ONLY
>
> PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
> PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
> MIGRATION AUTHORIZATION = NOT ACTIVE
> CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE
> DEPLOYMENT AUTHORIZATION = NOT ACTIVE

Actor-level operational Daily Check raw data is retained for the active project duration plus 90 days. At expiry, **DELETE_OR_DEIDENTIFY_REQUIRED** applies.

This rule does not silently determine retention for other record classes. Consent records, security-audit evidence, legal/contract records, and de-identified aggregate reports require separate classification, lawful purpose, access boundary, retention period, disposal action, and owner. A longer period for one class must not extend raw Daily Check retention by inheritance.

The policy creates no Production read entitlement. Production individual raw-response access remains DENY for every Production role.
