# Gate C0 Limitations

GATE-C0-ENTERPRISE-PROVIDER-REVIEW-001 / GATE-C0-0.1-DRAFT / HUMAN-APPROVAL-039

Status: **PASS**

Review date: 2026-09-04

> REVIEW ONLY. Runtime, tests, environment files, cloud resources, App Check registration/enforcement, IAM, deployment, and Pilot activation remain unauthorized.

## Limitations

- No Enterprise provider code was implemented; current v3 provider remains installed behavior.
- No App Check or reCAPTCHA API was enabled and no Enterprise key was created or registered.
- The empty Pilot site-key value prevents App Check initialization and is expected until Gate C1.
- No hosted network App Check test was run.
- No IAM principal was resolved, guessed, inspected, or changed.
- Passing local builds does not activate App Check enforcement, write, deployment, or Pilot authority.
- Unrelated pre-existing dirty files remain outside C0 scope and unstaged.

## Official Guidance Boundary

The official Firebase pages below were checked on 2026-09-04. They support the target design but do not themselves authorize any repository or cloud mutation.

| title | url | lastUpdated | finding |
| --- | --- | --- | --- |
| Get started using App Check with reCAPTCHA v3 in web apps | https://firebase.google.com/docs/app-check/web/recaptcha-provider | 2026-08-24 UTC | Enterprise is recommended for new integrations and v3 upgrades are strongly recommended when possible. |
| Get started using App Check with reCAPTCHA Enterprise in web apps | https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider | 2026-08-20 UTC | Enterprise provider is supported; App Check requires a score-based Web key; production keys must not include localhost. |
| Firebase JavaScript App Check API reference | https://firebase.google.com/docs/reference/js/app-check | 2026-08-28 UTC | Exports Enterprise and v3 providers; getLimitedUseToken is for non-Firebase backends protected by replay protection. |
| Verify App Check tokens from a custom backend | https://firebase.google.com/docs/app-check/custom-resource-backend | 2026-08-09 UTC | Backend replay protection uses verifyToken with consume true and requires rejection when alreadyConsumed is true. |
