# Reconciliation Operating Model

> DESIGN REVIEW ONLY
> PRODUCTION WRITE NOT AUTHORIZED
> PILOT NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> APP CHECK CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

Status: **DESIGN REVIEW ONLY**. No implementation or execution authority is granted.

| stage | owner | input | allowedAction | prohibitedAction | evidence | escalation |
| --- | --- | --- | --- | --- | --- | --- |
| Detection | Detection Owner | Privacy-safe divergence or security event | Classify and queue | Modify any record | Event code and correlation ID | Technical Operator |
| Technical containment | Technical Operator | Approved incident ticket | Gate OFF, preserve evidence, inspect scoped records | Delete, overwrite, infer, or rewrite identity | Containment log | TEAM CHIU Operational Reviewer |
| Operational review | TEAM CHIU Operational Reviewer | Scoped evidence package | Classify operational disposition | Edit identity, missingCode, Legacy record or historical answer | Reviewer record | Product Owner Approval |
| Decision | Product Owner Approval | Technical and operational findings | Approve a separately authorized correction or continued shutdown | Retroactive undocumented mutation | Explicit Product Owner decision | Separate implementation authorization |
