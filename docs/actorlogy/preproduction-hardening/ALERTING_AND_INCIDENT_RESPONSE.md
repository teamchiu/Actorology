# Alerting and Incident Response

> DESIGN REVIEW ONLY
> PRODUCTION WRITE NOT AUTHORIZED
> PILOT NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> APP CHECK CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

Status: **DESIGN REVIEW ONLY**. No implementation or execution authority is granted.

| eventClass | severityClass | operatorAction | automaticGateAction | productOwnerEscalation |
| --- | --- | --- | --- | --- |
| PRIVACY_BOUNDARY_VIOLATION | CRITICAL | Contain and preserve evidence | OFF | IMMEDIATE_REQUIRED |
| ENVIRONMENT_ESCAPE_ATTEMPT | CRITICAL | Verify environment identity | OFF | IMMEDIATE_REQUIRED |
| PROJECT_MISMATCH | HIGH | Inspect project resolution | OFF | REQUIRED |
| APP_CHECK_FAILURE | HIGH | Inspect configuration and token verification | OFF | CONDITIONAL |
| AUTHORITY_GATE_FAILURE | HIGH | Inspect role, membership and consent evidence | OFF | CONDITIONAL |
| IDEMPOTENCY_CONFLICT | MEDIUM | Queue non-destructive review | PRODUCT_OWNER_DECISION_REQUIRED | CONDITIONAL |
| CANONICAL_LEGACY_DIVERGENCE | HIGH | Preserve Legacy and open reconciliation | OFF | REQUIRED |
| VERSION_DRIFT | HIGH | Block incompatible write | OFF | REQUIRED |
| RECONCILIATION_REQUIRED | MEDIUM | Assign reviewer | PRODUCT_OWNER_DECISION_REQUIRED | CONDITIONAL |

Quantitative thresholds remain PRODUCT_OWNER_DECISION_REQUIRED.