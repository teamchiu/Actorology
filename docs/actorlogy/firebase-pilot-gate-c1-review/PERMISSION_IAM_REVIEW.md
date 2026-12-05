# Permission and IAM Review

Status: **PARTIAL / BLOCKED C1-B03 — NO IAM CHANGE AUTHORIZED**

Official minimum role references:

- API enablement: `roles/serviceusage.serviceUsageAdmin`, including
  `serviceusage.services.enable`
- key creation/management: `roles/recaptchaenterprise.admin`, including
  `recaptchaenterprise.keys.create`
- App Check registration: `roles/firebaseappcheck.admin`, including
  `firebaseappcheck.recaptchaEnterpriseConfig.update`

Read-only project `testIamPermissions` confirmed all nine planned get/list/
create/update/enable permissions for the currently selected, previously
approved Product Owner account. That account already has `roles/owner` on the
Pilot project. Gate C1 grants no role and recommends no new broad role; it only
records project-level permission evidence observed on 2026-09-04, not complete
enablement authorization. Service Usage also requires
`servicemanagement.services.bind` on each service. The project-level nine-item
probe did not establish this service-resource permission. No new IAM binding
is proposed; verify service access before declaring no change is needed.

The historical nine-item probe also checked services.update; that is evidence
of a capability, not permission to change enforcement, and is not required by
the registration-only proposal. Service Usage IAM requirements were rechecked
against the linked official reference on 2026-09-07.

`roles/firebaseappcheck.tokenVerifier` and any Gen2 runtime principal are out
of scope. No principal was guessed.

Sources checked 2026-09-04: [Service Usage IAM](https://cloud.google.com/service-usage/docs/access-control),
[reCAPTCHA key guidance](https://firebase.google.com/docs/app-check/recaptcha-keys),
[Firebase App Check IAM](https://cloud.google.com/iam/docs/roles-permissions/firebaseappcheck).

## HAP-044 correction after C1A

C1A verified the current unconditional Owner binding and all 11 required
permissions, including service bind. C1-B03 is resolved. No new binding is
needed or proposed for C1B; Owner-derived permissions must not be granted again.
`roles/firebaseappcheck.tokenVerifier` remains a separate future gate.
