# App Check Registration Specification

Status: **FROZEN FOR FUTURE AUTHORIZATION**

Exact resource:

`projects/157749312265/apps/1:157749312265:web:4a1035e9f5fb5dda9c31d8/recaptchaEnterpriseConfig`

| Field | Value |
| --- | --- |
| Firebase app | `Actorlogy Pilot Web` only |
| Provider | reCAPTCHA Enterprise |
| Site key | Exact future key returned and read back from the target project |
| Token TTL | `3600s` |
| Risk threshold | `riskAnalysis.minValidScore = 0.5` |
| Enforcement | OFF |

Registration is an exact REST `PATCH` of the resource above. No App Check
service enforcement resource may be patched in the same authorization. After
registration, the config must be read back and all service enforcement modes
must be read and remain unenforced.

Source checked 2026-09-04: [RecaptchaEnterpriseConfig REST resource](https://firebase.google.com/docs/reference/appcheck/rest/v1/projects.apps.recaptchaEnterpriseConfig).

## HAP-044 correction — C1C only

The registration candidate is removed from C1B and assigned exclusively to a
separate C1C authorization. C1C must acknowledge that PATCH transitions State A
(UNCONFIGURED metadata) to State B and documented exact reversal to State A is
not guaranteed because this resource has no DELETE. Enforcement stays OFF.
