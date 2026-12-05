# Corrected Security Boundary

- C1B owns key preparation only; C1C owns one-way metadata registration only.
- Exact project/resource scoping and post-mutation read-back are mandatory.
- Key: one WEB/SCORE Pilot key, exact two domains, no localhost/custom domain,
  allow-all false, domain verification retained, no checkbox/invisible/challenge.
- Enforcement remains OFF through C1B, C1C, and local integration. Any earlier
  enforcement plan is BLOCKED until hosted metrics/E2E receive later authority.
- `OPERATIONAL_SAFE_STOP` after C1C means enforcement OFF, no Hosting/Functions
  deploy, no Production Pilot, no served site-key use, and retention of dormant
  referenced metadata/key pending separate review. It is not metadata rollback.
- tokenVerifier/IAM, env mutation, Hosted E2E and deployments remain separate.

Key architecture sources checked 2026-09-07:
[Firebase Enterprise setup](https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider),
[Google Web key](https://docs.cloud.google.com/recaptcha/docs/create-key-website).
