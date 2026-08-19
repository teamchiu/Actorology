# Rollback Runbook

> DESIGN REVIEW ONLY
> PRODUCTION WRITE NOT AUTHORIZED
> PILOT NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> APP CHECK CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

Status: **DESIGN REVIEW ONLY**. No implementation or execution authority is granted.

| step | action | owner | evidence |
| --- | --- | --- | --- |
| 1 | detect | Detection Owner | Privacy-safe alert event |
| 2 | classify severity | Detection Owner | Incident class and qualitative severity |
| 3 | disable Canonical gate | Technical Operator | Audited server-owned gate decision |
| 4 | preserve Legacy authority | Technical Operator | Legacy endpoint and record integrity verification |
| 5 | stop further Canonical writes | Technical Operator | Fail-closed write refusal |
| 6 | preserve evidence | Technical Operator | Immutable privacy-safe incident package |
| 7 | identify affected synthetic or authorized pilot records | Technical Operator | Scoped identifiers outside general logs |
| 8 | create reconciliation queue | Detection Owner | No automatic mutation |
| 9 | perform operator review | TEAM CHIU Operational Reviewer | Reviewed disposition |
| 10 | obtain Product Owner decision | Product Owner Approval | Explicit written decision |
| 11 | evaluate restore criteria | Technical Operator | All blockers closed and dry-run PASS |
| 12 | post-incident review | Product Owner Approval | Root cause, controls and residual risk |

Automatic destructive rollback is prohibited.