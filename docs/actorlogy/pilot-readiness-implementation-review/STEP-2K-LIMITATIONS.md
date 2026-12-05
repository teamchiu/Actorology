# Step 2K Limitations

> Status: PILOT_READINESS_IMPLEMENTATION_AUTHORIZATION_REVIEW · APRIR-0.1-DRAFT · REVIEW ONLY
>
> PILOT READINESS IMPLEMENTATION AUTHORIZATION = NOT ACTIVE
> PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
> PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
> DEPLOYMENT AUTHORIZATION = NOT ACTIVE
> MIGRATION AUTHORIZATION = NOT ACTIVE
> CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE

Step 2K inspected repository source, installed SDK APIs, lockfiles and official public documentation. It did not access a Firebase project, Console or project API; did not create a project; did not change IAM, App Check, Hosting, Rules, Runtime, UI or dependencies; and did not deploy, migrate, backfill or delete data.

## Preserved Boundaries

| field | value |
| --- | --- |
| actorSelfCanonicalDirectRead | OFF |
| actorCrossUserRead | DENY |
| teamChiuCanonicalDirectRead | OFF |
| productionIndividualRawRead | DENY |
| researchRead | SEPARATE_AUTHORIZATION_REQUIRED |
| bodyAnswered | BLOCKED |
| support | DEFERRED |
| rulesDecision | NO_RULES_CHANGE_REQUIRED_FOR_FIRST_HARDENING |
| runtimeDiffRequired | 0 |
| rulesDiffRequired | 0 |
| uiDiffRequired | 0 |
| firebaseConfigDiffRequired | 0 |
| aprrDiffRequired | 0 |
| frozenStackDiffRequired | 0 |

## Official References

- https://firebase.google.com/docs/app-check/custom-resource-backend
- https://firebase.google.com/docs/reference/js/app-check
- https://firebase.google.com/docs/functions/manage-functions
- https://firebase.google.com/docs/projects/iam/roles-predefined-product
- https://firebase.google.com/docs/firestore/ttl
- https://github.com/advisories/GHSA-qwww-vcr4-c8h2
- https://github.com/advisories/GHSA-8r6m-32jq-jx6q

Real actor/staff data used: **NO**. Synthetic hosted execution: **NOT RUN**. Production access: **0**.
