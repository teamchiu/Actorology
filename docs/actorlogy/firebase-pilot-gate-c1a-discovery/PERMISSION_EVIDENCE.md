# Permission Evidence

PASS. Current Product Owner account has an unconditional project Owner binding.
Read-only `testIamPermissions` returned all 11 requested permissions:
service enable/disable and service bind; reCAPTCHA key create/get/list/update/delete;
App Check Enterprise config get/update; App Check services get. This proves
capability, not authority to use forbidden mutations. IAM mutation was zero.

Official role indexes checked 2026-09-07 confirm Owner inclusion:
[Service Usage](https://docs.cloud.google.com/service-usage/docs/access-control),
[Service Management](https://docs.cloud.google.com/iam/docs/roles-permissions/servicemanagement),
[reCAPTCHA Enterprise](https://docs.cloud.google.com/iam/docs/roles-permissions/recaptchaenterprise),
[Firebase](https://docs.cloud.google.com/iam/docs/roles-permissions/firebase).
