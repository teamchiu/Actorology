# Hosted Domain Decision

Status: **PASS — EXACT TWO-DOMAIN SET FROZEN**

Allowed domains are exactly:

1. `actorlogy-pilot-kr-01.web.app`
2. `actorlogy-pilot-kr-01.firebaseapp.com`

Firebase documents that a Hosting site serves the same deployed content and
configuration on its `SITE_ID.web.app` and `SITE_ID.firebaseapp.com` origins.
The accepted set therefore covers both default origins for the one Pilot site.
No custom domain, wildcard, localhost, port, path or unrelated origin is
included. Domain verification remains enabled.

This is an exact configured domain list, not an exact-origin security boundary:
reCAPTCHA domain matching also covers subdomains. Hosting behavior is documented,
not verified by a hosted network E2E in this review.

[Domain flag semantics](https://docs.cloud.google.com/sdk/gcloud/reference/recaptcha/keys/create)
checked 2026-09-04.

Sources checked 2026-09-04: [Firebase Hosting](https://firebase.google.com/docs/hosting),
[Hosting resources](https://firebase.google.com/docs/hosting/manage-hosting-resources).

## HAP-044 corrected decision

The exact two-domain set is retained for C1B: no localhost, custom domain,
wildcard or allow-all. This is key configuration, not App Check registration.
