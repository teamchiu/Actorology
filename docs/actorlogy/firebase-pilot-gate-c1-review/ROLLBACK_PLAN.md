# Rollback Plan

Status: **BLOCKED C1-B02 — CONTAINMENT DEFINED; FULL RESTORATION UNVERIFIED**

None of the following recovery actions is authorized for execution in C1 Review.

| Failure | Containment and proposed recovery |
| --- | --- |
| A. API enablement failure | Stop and read exact API state/operation result. Do not blindly retry a mutation with uncertain outcome. Enabled API is residual state, not rollback success. Disable only after dependency-impact verification and separate explicit authority; never disable dependent services automatically. |
| B. Wrong new key domains | Do not register/deploy. Under future correction authority PATCH only domain fields on the exact new key, then GET and verify. |
| B. Wrong platform/integration | Quarantine unused key. Platform conversion is unsupported. Do not assume integration conversion is possible. Replacement or irreversible deletion requires separate reviewed authority; deletion is last resort. |
| C. Conflicting existing registration | Stop before PATCH; preserve configuration. Never overwrite it under this new-registration proposal. |
| C. Wrong new registration | Stop local integration/deployment; enforcement must remain OFF. Documented PATCH permits forward correction, but restoration to absent registration is not established: C1-B02. |
| D. Wrong TTL/threshold | Under future correction authority PATCH only wrong fields to 3600s / 0.5, then GET config and service enforcement. Any enforcement ON requires separate authority; do not silently change it. |
| E. Wrong local site key | Restore only the pre-change ignored .env.pilot value from an unlogged local snapshot. Verify ignored status and rebuild; no other env changes. |

Proposed mutable-domain correction (not executed):

```text
PATCH https://recaptchaenterprise.googleapis.com/v1/projects/actorlogy-pilot-kr-01/keys/FUTURE_VERIFIED_KEY_ID?updateMask=webSettings.allowedDomains,webSettings.allowAllDomains
```

Body `name` must equal that generated key resource; `webSettings` contains the
two approved domains in `allowedDomains` and `allowAllDomains=false`. GET the
same resource immediately. This does not repair wrong platform/integration.
TTL/threshold repair uses the exact App Check resource/JSON from
EXACT_CHANGE_SEQUENCE.md with only the corresponding updateMask fields.

The documented Enterprise-config API exposes get/batchGet/patch, not delete.
Do not invent unregister, empty-site-key rollback or generic key disable.
Forward repair is not full restoration. Before approval, verify supported
restoration or obtain explicit owner/security acceptance of exact residual state
and containment. API disabling is not an assumed substitute for unregistering.

Never delete project, Web App, Firestore or Auth; never modify Auth users.
No deletion or recovery mutation was performed.

Rechecked 2026-09-07:
[Enterprise config API](https://firebase.google.com/docs/reference/appcheck/rest/v1/projects.apps.recaptchaEnterpriseConfig),
[key PATCH](https://docs.cloud.google.com/recaptcha/docs/reference/rest/v1/projects.keys/patch).
Checked 2026-09-04: [Manage keys](https://cloud.google.com/recaptcha/docs/manage-keys).

## HAP-044 final rollback correction

`EXACT_ABSENCE_ROLLBACK_AVAILABLE = FALSE`. C1B preserves State A by never
PATCHing App Check. C1C is a separate one-way metadata gate. After registration,
the supported containment is `OPERATIONAL_SAFE_STOP`: enforcement OFF, no
deployment/Pilot activation/served site-key use, and retain dormant referenced
config/key pending separate review. This is explicitly not exact rollback.
