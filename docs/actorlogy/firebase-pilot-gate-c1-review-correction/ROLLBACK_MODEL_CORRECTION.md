# Rollback Model Correction

`STATE A = UNCONFIGURED_APP_CHECK_METADATA`; `STATE B = CONFIGURED_APP_CHECK_ENTERPRISE_METADATA`.
The documented transition A → B uses PATCH, but no documented DELETE reverses B
to exact A. Therefore `EXACT_ABSENCE_ROLLBACK_AVAILABLE = FALSE`.

The original C1 BLOCKED record is preserved. This correction accepts the absence
rollback limitation as a design constraint and moves config PATCH into a distinct
one-way authorization Gate C1C. It never calls forward repair or API disable an
exact metadata rollback.

Official resource methods checked 2026-09-07: `batchGet`, `get`, `patch` only.
[Firebase REST resource](https://firebase.google.com/docs/reference/appcheck/rest/v1/projects.apps.recaptchaEnterpriseConfig).
