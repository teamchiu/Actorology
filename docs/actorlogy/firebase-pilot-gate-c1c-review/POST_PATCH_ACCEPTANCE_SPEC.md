# POST PATCH ACCEPTANCE SPEC

Authority: HUMAN-APPROVAL-050. Parent frozen C1B: 1034aaaa05baf56dd0a9a9549bd66ccbe973d750.

A response alone is insufficient. After every dispatch outcome, GET the exact config independently and verify:

- GET name exact
- GET siteKey equals freshly verified C1B Key ID
- GET tokenTtl 3600s
- GET riskAnalysis.minValidScore 0.5
- Key count 1; identity/spec/domains unchanged
- Enforcement still OFF
- IAM/bound identities unchanged
- .env.pilot and all functional hashes unchanged

If siteKey matches but another invariant fails, registration may have occurred but the gate is BLOCKED_OPERATIONAL_SAFE_STOP, not PASS. No second PATCH or cleanup mutation. An independent C1C audit must follow before any local integration approval.

## Authority boundary

- APP CHECK CONFIG UPDATE AUTHORIZATION = FALSE
- APP CHECK ENFORCEMENT AUTHORIZATION = FALSE
- IAM CHANGE AUTHORIZATION = FALSE
- LOCAL PILOT SITE KEY INTEGRATION AUTHORIZATION = FALSE
- HOSTED E2E AUTHORIZATION = FALSE
- FUNCTIONS DEPLOYMENT AUTHORIZATION = FALSE
- HOSTING DEPLOYMENT AUTHORIZATION = FALSE
- PRODUCTION PILOT AUTHORIZATION = FALSE
