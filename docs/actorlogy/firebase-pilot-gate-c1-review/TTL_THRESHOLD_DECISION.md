# TTL and Threshold Decision

Status: **PASS — DEFAULTS RETAINED**

- Token TTL: **1 hour (`3600s`)**
- Minimum valid score: **0.5**

Firebase permits TTL from 30 minutes to 7 days and states that the 1-hour
default is reasonable for most apps. Shorter TTL improves the abuse window but
increases latency, attestation frequency, quota use and possible cost. For an
initial Pilot of at most 20 users, without score-distribution evidence, the
default is the least speculative baseline.

The 0.5 risk threshold is Firebase's recommended default. Threshold tuning is
separate from enforcement and requires observed Pilot score distribution. No
custom tuning is approved here.

Sources checked 2026-09-04: [Firebase Enterprise setup](https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider),
[REST TTL and risk fields](https://firebase.google.com/docs/reference/appcheck/rest/v1/projects.apps.recaptchaEnterpriseConfig).

## HAP-044 verification

Official resource specification rechecked 2026-09-07: unset/default TTL is
3600s, valid range 1800s–604800s, and default minimum score is 0.5. C1A's empty
config observation matches these defaults. These values apply to C1C only.
