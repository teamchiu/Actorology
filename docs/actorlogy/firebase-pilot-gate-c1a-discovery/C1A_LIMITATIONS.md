# C1A Limitations

- IAM service-account list GET returned HTTP 403 before and after; unbound
  service-account creation is `UNVERIFIED`. Full IAM policy and bound
  Google-managed identity hashes were verified unchanged.
- Services list returned zero records. This is recorded as no configured
  service-level baseline/replay enforcement, not a claim about future defaults.
- No Hosted E2E, deploy or token exchange occurred.
- C1A resolves C1 blockers B01 (hidden App Check state) and B03 (permission
  evidence). It does not resolve C1-B02: absence rollback remains unsupported.
- PASS authorizes only Gate C1 review correction, never actual mutation.
