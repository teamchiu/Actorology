# Service Identity Side-Effect Audit

Pre/post IAM binding hash is identical:
`697f1a7c1bd6ef54344e48dc1abfd8eccbf1ae12d709908d9cb37fd2afeabeaf`.
The two bound Google-managed identity hashes and set hash are also identical:
`a8fb742f3e518fea2fa04578ba7ecd575e52085ecff7109f603085e619bc0f5b`.
No new binding or bound service identity was observed; classification:
`NO_AUTO_PROVISIONED_GOOGLE_MANAGED_BINDING_SIDE_EFFECT`.

The separate IAM service-account list returned HTTP 403 both pre/post because
that API surface was unavailable; it was not enabled. Therefore creation of an
unbound service account is `UNVERIFIED`, not asserted absent. This limitation
does not hide an IAM binding change: the authoritative project policy was fully
compared. IAM mutation by Product Owner: **0**.
