# API Restore Evidence

Both authorized APIs were disabled with `disableDependentServices=false`, then
read back exactly:

- firebaseappcheck.googleapis.com: `DISABLED`
- recaptchaenterprise.googleapis.com: `DISABLED`

No dependent service disable, key/config/enforcement/IAM rollback, deletion or
other rollback command occurred. [Disable semantics](https://docs.cloud.google.com/service-usage/docs/reference/rest/v1/services/disable).
