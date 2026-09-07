# Gate C1 Limitations

Status: **BLOCKED**, finalized 2026-09-07. Cloud evidence remains dated 2026-09-04.

| Blocker | Missing evidence / resolution |
| --- | --- |
| C1-B01: hidden state | APIs disabled; keys, registration and enforcement unreadable. Absence/OFF cannot be inferred. Obtain verifiable state or separately approve narrowly staged enable-and-inspect work with risk disposition; no automatic key/config mutation. |
| C1-B02: rollback | Forward repair is not restoration of absent registration/disabled APIs. Verify supported restoration or obtain explicit owner/security acceptance of residual state and exact containment before mutation approval. |
| C1-B03: permission | Nine project permissions granted; service-resource servicemanagement.services.bind unverified. Establish access for both exact APIs with approved executor; no IAM grant here. |

Earlier gcloud unavailability is historical. On 2026-09-07 `Get-Command` resolves
gcloud.ps1; version/account and execution readiness have not been validated.
CLI availability alone is not execution approval.

No site key is guessed/created. Domain list is exact, but Google's matching
includes subdomains; it is not an exact-origin boundary. No hosted network E2E
was executed. Registration, metrics, enforcement, runtime IAM and deployment
remain separate gates. Cloud/key/IAM/config/env mutations remain zero.

Package integrity may PASS while external-change review remains BLOCKED.

## HAP-044 corrected disposition

C1A resolves C1-B01 and C1-B03. C1-B02 is not technically removed; HAP-044
accepts exact-absence rollback unavailability as a design constraint and splits
C1B/C1C. `UNBOUND_SERVICE_ACCOUNT_SIDE_EFFECT = UNVERIFIED` remains disclosed.
The corrected plan may PASS without converting either limitation into a false fact.
