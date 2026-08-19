# Pilot Rollback Criteria

> DESIGN REVIEW ONLY
> PRODUCTION WRITE NOT AUTHORIZED
> PILOT NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> APP CHECK CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

Status: **DESIGN REVIEW ONLY**. No implementation or execution authority is granted.

| setting | decision |
| --- | --- |
| rollbackTrigger | Any Pilot stop criterion or Product Owner stop decision |
| gateAction | Canonical gate OFF |
| legacyAction | Preserve Legacy authority and availability |
| canonicalAction | Stop new writes; preserve existing evidence; no automatic deletion |
| evidenceRetention | PRODUCT_OWNER_DECISION_REQUIRED |
| reconciliationRequired | true |
| operatorOwner | Technical Operator plus TEAM CHIU Operational Reviewer |
| productOwnerApproval | Required for data action and restart |
| restartRequirement | Root cause closed, controls retested, rollback dry-run PASS, explicit Product Owner approval |

Automatic data deletion is prohibited.