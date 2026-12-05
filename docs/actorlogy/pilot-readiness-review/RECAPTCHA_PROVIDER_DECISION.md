# reCAPTCHA Provider Decision

> Status: PILOT_READINESS_GAP_CLOSURE_REVIEW · APRR-0.1-DRAFT · REVIEW ONLY
>
> PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
> PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
> MIGRATION AUTHORIZATION = NOT ACTIVE
> CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE
> DEPLOYMENT AUTHORIZATION = NOT ACTIVE

Decision: **KEEP_V3_FOR_INITIAL_PILOT_CANDIDATE**—not Pilot authorization.

The repository's frozen Web baseline is reCAPTCHA v3. For one project and at most 20 users, changing provider inside this review would add an unapproved migration without resolving the current blockers: dedicated-project registration, enforcement configuration, and hosted A–C evidence. Therefore v3 may remain the initial Pilot candidate only if those blockers pass and monitoring is established.

Firebase recommends reCAPTCHA Enterprise for new integrations and recommends that v3 integrations upgrade when possible. Enterprise provides additional risk/fraud signals and a documented no-cost assessment allowance, but quota/cost and key configuration still require review. Enterprise is the required future hardening candidate before scale expansion, or earlier if hosted security/abuse evidence warrants it.

No provider migration, key creation, Firebase configuration, or enforcement change occurred.
