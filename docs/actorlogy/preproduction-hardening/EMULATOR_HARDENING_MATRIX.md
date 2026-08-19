# Emulator Hardening Matrix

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
| EH-01 | App Check enforcement simulation | Missing/invalid token denied before datastore |
| EH-02 | Rules actor-self read | Only exact actor and project membership allowed |
| EH-03 | Rules cross-user read | Denied |
| EH-04 | Rules TEAM CHIU project scope | Outside-project denied |
| EH-05 | Production role read | Denied |
| EH-06 | Unknown role | Denied |
| EH-07 | Client Canonical write | Denied by Rules |
| EH-08 | Server Canonical write candidate | Allowed only through complete server gate |
| EH-09 | Feature default OFF | No Canonical datastore access |
| EH-10 | Malformed config | Fail closed |
| EH-11 | Wrong project | Fail closed |
| EH-12 | Wrong environment | Fail closed |
| EH-13 | Idempotency retry | One logical record |
| EH-14 | Idempotency conflict | Conflict and no mutation |
| EH-15 | Rollback gate-off | Canonical stops; Legacy remains |
| EH-16 | Reconciliation event | PII-free queue event; no automatic edit |
| EH-17 | Version mismatch | Denied |
| EH-18 | Body answered | Blocked |
| EH-19 | Support fields | Deferred |
| EH-20 | Legacy preservation | Candidate failure never deletes or changes Legacy |
