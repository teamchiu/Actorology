# AMBIGUOUS PATCH RECONCILIATION

Authority: HUMAN-APPROVAL-050. Parent frozen C1B: 1034aaaa05baf56dd0a9a9549bd66ccbe973d750.

Future execution policy: authenticate first, persist a privacy-safe attempt marker before sending, maximum ONE PATCH, no automatic retry/redirect, 30-second HTTP and 45-second outer timeout. A crash does not clear the attempt marker.

Success, HTTP failure and transport timeout all lead to independent GET. At most three read-only GET attempts, two seconds apart; all unavailable => BLOCKED_UNVERIFIED.

```json
{
  "exactKey": "RECONCILED_SUCCESS",
  "absentKey": "NO_REGISTRATION_CONFIRMED / BLOCK",
  "unexpectedKey": "CRITICAL_BLOCK",
  "getUnavailable": "BLOCKED_UNVERIFIED",
  "otherInvariantMismatch": "BLOCKED_OPERATIONAL_SAFE_STOP",
  "secondPatchAllowed": false,
  "readOnlyGetAttemptsMaximum": 3,
  "delayBetweenReadAttemptsSeconds": 2,
  "noSpeculativeRepair": true
}
```

RECONCILED_SUCCESS describes key registration only; full post-invariant acceptance remains required. A late-arriving ambiguous write cannot justify a retry after an absent GET; preserve BLOCK and seek separately authorized review. Never issue speculative repair.

## Authority boundary

- APP CHECK CONFIG UPDATE AUTHORIZATION = FALSE
- APP CHECK ENFORCEMENT AUTHORIZATION = FALSE
- IAM CHANGE AUTHORIZATION = FALSE
- LOCAL PILOT SITE KEY INTEGRATION AUTHORIZATION = FALSE
- HOSTED E2E AUTHORIZATION = FALSE
- FUNCTIONS DEPLOYMENT AUTHORIZATION = FALSE
- HOSTING DEPLOYMENT AUTHORIZATION = FALSE
- PRODUCTION PILOT AUTHORIZATION = FALSE
