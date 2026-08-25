# Pilot Entry Preconditions

> Status: PILOT_READINESS_GAP_CLOSURE_REVIEW · APRR-0.1-DRAFT · REVIEW ONLY
>
> PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
> PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
> MIGRATION AUTHORIZATION = NOT ACTIVE
> CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE
> DEPLOYMENT AUTHORIZATION = NOT ACTIVE

Pilot entry remains unauthorized. Every blocking gap must close with reviewed evidence:

- dedicated project identifiers/configuration and environment isolation reviewed without secrets;
- hosted synthetic App Check A–C PASS evidence, including wrong-project rejection under C, plus D–E if replay consumption is implemented;
- separately authorized replay/token-consumption implementation and tests;
- token-consumption service-account IAM review proving the least-privilege Firebase App Check Token Verifier role;
- separately authorized retention job/runbook/verification controls;
- separately authorized critical alert routing, gate-off runbook, and evidence tests;
- roster enforcement for one project and at most 20 Web/PWA users;
- fresh dependency audit with no reachable Critical/High runtime advisory and explicit security acceptance for non-reachable High findings;
- Canonical Direct Read OFF, Production Raw Read DENY, Body ANSWERED BLOCKED, and Support DEFERRED;
- rollback and reconciliation owners explicitly assigned, with no automatic destructive rollback;
- Unit, lint, root build, Functions build, Manifest integrity, and frozen Runtime/Rules/UI diff all PASS.

Meeting these preconditions permits only a future Product Owner Pilot authorization decision; it does not automatically activate Pilot authority.
