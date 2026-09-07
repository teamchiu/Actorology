# Current External State Inventory

Status: **BLOCKED — PARTIAL READ-ONLY EVIDENCE**

Read-only observation: 2026-09-04 14:19:42 KST.

| Resource | Current evidence |
| --- | --- |
| Project | `actorlogy-pilot-kr-01`, number `157749312265`, ACTIVE |
| Firebase Web App | Exactly one active app: `Actorlogy Pilot Web` |
| App ID | `1:157749312265:web:4a1035e9f5fb5dda9c31d8` |
| `recaptchaenterprise.googleapis.com` | DISABLED |
| `firebaseappcheck.googleapis.com` | DISABLED |
| Existing Enterprise keys | UNVERIFIED because API is disabled |
| Enterprise App Check config | UNVERIFIED because API is disabled |
| App Check service enforcement | UNVERIFIED because API is disabled |
| Current account role | Existing `roles/owner`; no binding changed |
| Required permission preflight | 9/9 granted by read-only `testIamPermissions` |

The disabled service state matches Gate B's inactive-control-plane evidence.
This review does not infer that persistent keys/configuration cannot exist
behind a disabled API. A future authorized run must enable each exact API,
immediately read current state, and stop before creation/registration if the
state is unexpected. No credential value or account identifier was persisted.

This observation was not refreshed on 2026-09-07. Hidden registration and
enforcement remain C1-B01; API enablement to reveal them is itself a mutation
requiring separate scoped approval, not an authorized next action here.

## HAP-044 correction after C1A

The BLOCKED snapshot above remains historical. C1A commit `e0de19d...` resolved
the hidden state: key count 0; siteKey absent; default TTL 3600s and score 0.5;
service/enforcement/resource-policy records 0; both APIs restored DISABLED.
IAM/bound identity hashes were unchanged. Unbound service accounts remain
`UNVERIFIED` and are not claimed absent.
