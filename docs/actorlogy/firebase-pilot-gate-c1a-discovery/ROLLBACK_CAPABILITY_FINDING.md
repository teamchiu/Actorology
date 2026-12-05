# Rollback Capability Finding

Official Firebase REST documentation checked 2026-09-07 exposes only
`batchGet`, `get`, and `patch` for RecaptchaEnterpriseConfig. It exposes no
DELETE method. Exact unregistered-state rollback is therefore **not claimed**.

[Official Enterprise config methods](https://firebase.google.com/docs/reference/appcheck/rest/v1/projects.apps.recaptchaEnterpriseConfig).

C1A performed no config mutation. Its only rollback operation was disabling the
two temporarily enabled APIs with dependent-service cascade disabled.
