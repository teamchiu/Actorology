# Pilot Gap Register

> Status: PILOT_READINESS_GAP_CLOSURE_REVIEW · APRR-0.1-DRAFT · REVIEW ONLY
>
> PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
> PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
> MIGRATION AUTHORIZATION = NOT ACTIVE
> CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE
> DEPLOYMENT AUTHORIZATION = NOT ACTIVE

| Gap | Name | Status | Implementation | Test | PO input | Pilot blocking |
|---|---|---|---:|---:|---:|---:|
| PILOT-GAP-001 | Dedicated Firebase Pilot Project | OPEN_PRODUCT_OWNER_CONFIGURATION_REQUIRED | true | true | true | true |
| PILOT-GAP-002 | Hosted App Check Browser E2E | OPEN_HOSTED_E2E_REQUIRED | true | true | false | true |
| PILOT-GAP-003 | App Check Replay / Token Consumption | OPEN_IMPLEMENTATION_AUTHORIZATION_REQUIRED | true | true | true | true |
| PILOT-GAP-004 | Retention Policy | POLICY_DEFINED_IMPLEMENTATION_OPEN | true | true | true | true |
| PILOT-GAP-005 | Security Alert Thresholds | POLICY_DEFINED_IMPLEMENTATION_OPEN | true | true | false | true |
| PILOT-GAP-006 | Exact Pilot Size | CLOSED_BY_PRODUCT_OWNER_BASELINE | false | true | false | false |
| PILOT-GAP-007 | Dependency Advisories | REVIEWED_SECURITY_ACCEPTANCE_OPEN | true | true | true | true |

Each row is independently gated. Closing one gap does not close or waive another, and review completion does not grant Production or Pilot authority.
