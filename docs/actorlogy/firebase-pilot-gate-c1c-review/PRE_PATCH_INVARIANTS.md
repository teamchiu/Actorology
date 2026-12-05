# PRE PATCH INVARIANTS

Authority: HUMAN-APPROVAL-050. Parent frozen C1B: 1034aaaa05baf56dd0a9a9549bd66ccbe973d750.

Immediately before any future authorized dispatch, independently verify every item:

- New explicit execution HAP accepts one-way metadata risk and exact scope
- Correct project number and app identity
- Both APIs ENABLED
- Paginated key count exactly 1
- Exact C1B key resource hash and unchanged WEB/SCORE/spec/domains
- Live siteKey absent
- Live tokenTtl 3600s
- Live minValidScore 0.5
- Enforcement OFF / zero records
- IAM/bound identity unchanged and update permission present
- Environment and runtime hashes unchanged
- Single operator; no concurrent config writer; no outstanding ambiguous request

Any mismatch or unavailable read => STOP. No enable/disable, IAM repair, key mutation or config repair. Fetch the live Key ID only after exact count/spec/identity checks. Approval must be new and explicitly permit one PATCH; HAP-050 does not.

## Authority boundary

- APP CHECK CONFIG UPDATE AUTHORIZATION = FALSE
- APP CHECK ENFORCEMENT AUTHORIZATION = FALSE
- IAM CHANGE AUTHORIZATION = FALSE
- LOCAL PILOT SITE KEY INTEGRATION AUTHORIZATION = FALSE
- HOSTED E2E AUTHORIZATION = FALSE
- FUNCTIONS DEPLOYMENT AUTHORIZATION = FALSE
- HOSTING DEPLOYMENT AUTHORIZATION = FALSE
- PRODUCTION PILOT AUTHORIZATION = FALSE
