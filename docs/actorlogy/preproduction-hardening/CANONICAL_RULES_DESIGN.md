# Canonical Rules Design

> DESIGN REVIEW ONLY
> PRODUCTION WRITE NOT AUTHORIZED
> PILOT NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> APP CHECK CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

Status: **DESIGN REVIEW ONLY**. No implementation or execution authority is granted.

Production path placeholder: `CANONICAL_PRODUCTION_PATH_PRODUCT_OWNER_DECISION_REQUIRED`. No collection or Rules change is authorized.

## Minimum Rules

- Canonical client write DENY
- Canonical server write through trusted Admin/server authority only
- Actor cross-user read DENY
- Production individual read DENY
- Unknown role DENY
- Research read DENY without separate authorization and consent
- Default DENY

## Recommendations

| candidate | benefit | privacyRisk | implementationComplexity | testRequirement | authorizationRequirement |
| --- | --- | --- | --- | --- | --- |
| Actor privacy-filtered self-read | Supports actor access to their own submitted history | Schema or membership error could expose another actor or project | HIGH | Rules emulator UID, membership, stale consent, cross-user and cross-project matrix | SEPARATE_RULES_AND_DIRECT_READ_IMPLEMENTATION_APPROVAL |
| TEAM CHIU server-mediated project view | Provides operational support with minimum necessary fields | Project scoping or consent filtering failure exposes sensitive responses | HIGH | Function authorization, project intersection, revocation and field-redaction E2E | SEPARATE_ACCESS_VIEW_IMPLEMENTATION_APPROVAL |
| Direct staff read of raw Canonical store | Lower implementation overhead | High-volume enumeration and raw-response exposure | MEDIUM | Not applicable because recommendation is DENY | NOT_RECOMMENDED |
