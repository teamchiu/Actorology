# Browser E2E Matrix

> DESIGN REVIEW ONLY
> PRODUCTION WRITE NOT AUTHORIZED
> PILOT NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> APP CHECK CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

Status: **DESIGN REVIEW ONLY**. No implementation or execution authority is granted.

Execution status: **NOT RUN — DESIGN REVIEW ONLY**.

| id | scenario | expected |
| --- | --- | --- |
| BE-01 | Actor login | Verified session required |
| BE-02 | Approval | Unapproved actor denied |
| BE-03 | Membership | Only selected authorized project accepted |
| BE-04 | Consent | Missing or stale consent denied |
| BE-05 | Daily Check | Legacy public contract retained |
| BE-06 | Legacy success | Server-confirmed submission shown |
| BE-07 | Canonical gate OFF | No visible behavioral difference |
| BE-08 | Network retry | Idempotent behavior and no duplicate |
| BE-09 | Stale consent | Re-consent required |
| BE-10 | Wrong project | Forbidden without fallback |
| BE-11 | Session expiration | Unauthorized and no write |
| BE-12 | App Check rejection | Generic safe error; no write |
| BE-13 | Cross-user protection | No other actor data visible |
| BE-14 | Staff scoped view candidate | Only assigned project and approved fields |
| BE-15 | Rollback gate OFF | Legacy remains unaffected |
