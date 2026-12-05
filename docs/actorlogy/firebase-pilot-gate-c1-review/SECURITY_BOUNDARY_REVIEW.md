# Security Boundary Review

Status: **PASS**

- Every future command carries `--project=actorlogy-pilot-kr-01`; REST calls
  carry the exact project resource. Repository Firebase defaults are unused.
- The production key is WEB/SCORE, exact-domain verified, challenge-free and
  excludes localhost.
- The key identifier is a public site key, but it remains out of committed
  evidence and is stored only in ignored `.env.pilot` after read-back.
- Account identifiers, OAuth tokens and credential objects are neither printed
  nor persisted by the read-only inventory.
- Registration and enforcement are separate mutations. The plan contains no
  service enforcement PATCH.
- IAM binding changes, `roles/firebaseappcheck.tokenVerifier`, Gen2 principals,
  Hosting/Functions deploy and Hosted E2E are outside Gate C1.
- Actor-to-Actor, cross-project and Production individual-data authority remain
  zero; no application data is read or written.

Threat controlled: wrong-project mutation. The target principal is the
approved Product Owner account and the target resources are the exact Pilot
project, its sole active Web App and one dedicated key. Any identity or
read-back mismatch denies continuation.

## HAP-044 corrected boundary

C1B owns key preparation only; C1C owns config PATCH only. No authorization may
bundle them. Enforcement remains OFF throughout C1B, C1C and local integration.
The unbound service-account side effect stays `UNVERIFIED`; unchanged IAM policy,
bound identity set and restored APIs justify only the documented non-blocking
review disposition, not a claim of absence.
