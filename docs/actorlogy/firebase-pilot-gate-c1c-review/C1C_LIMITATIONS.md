# C1C LIMITATIONS

Authority: HUMAN-APPROVAL-050. Parent frozen C1B: 1034aaaa05baf56dd0a9a9549bd66ccbe973d750.

- No PATCH executed: actual registration success and post-PATCH behavior remain untested.
- Exact absent/unconfigured metadata rollback is NOT guaranteed; operational safe stop is not rollback.
- Future execution must repeat live invariants; this point-in-time review is not execution authorization.
- No documented compare-and-swap/etag field in this config contract; operator serialization and before/after checks are required but do not provide an atomic concurrency guarantee.
- UNBOUND_SERVICE_ACCOUNT_SIDE_EFFECT = UNVERIFIED. Full current IAM policy hash and bound identities match C1B.
- No Hosted E2E, client integration, runtime tests or deployment performed.
- Prior C1B recorded a historical HAP-048 scope-validator failure against new audit files; frozen evidence is preserved, not rewritten.

Approval/reference date is 2026-09-11. Work resumed and official sources were rechecked on 2026-09-12; no historical-page snapshot is claimed.

Credentials remain in process memory. Scan all new artifacts/docs/scripts for credential-shaped values and the full site-key value; only placeholder/hash/suffix may be committed. Full Unit/Build is NOT RUN because HAP-050 permits omission and functional diff is zero. Review-specific lint, validator, manifest/hash, protected-diff and credential scans are required.

## Authority boundary

- APP CHECK CONFIG UPDATE AUTHORIZATION = FALSE
- APP CHECK ENFORCEMENT AUTHORIZATION = FALSE
- IAM CHANGE AUTHORIZATION = FALSE
- LOCAL PILOT SITE KEY INTEGRATION AUTHORIZATION = FALSE
- HOSTED E2E AUTHORIZATION = FALSE
- FUNCTIONS DEPLOYMENT AUTHORIZATION = FALSE
- HOSTING DEPLOYMENT AUTHORIZATION = FALSE
- PRODUCTION PILOT AUTHORIZATION = FALSE
