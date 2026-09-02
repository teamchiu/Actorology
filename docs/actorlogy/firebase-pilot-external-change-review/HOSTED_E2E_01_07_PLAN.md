# Hosted E2E HOSTED-01..07 Plan

AFECR-001 / AFECR-0.1-DRAFT / parent APRIR-0.1-DRAFT

Correction authority: HUMAN-APPROVAL-028 / baseline 14a1e5cb64e0c63b96214ddd14041920f5b82d7e

Status: **FIREBASE_PILOT_EXTERNAL_CHANGE_AUTHORIZATION_REVIEW**

Review date: 2026-09-02

> REVIEW ONLY. This document authorizes no Firebase/GCP access or mutation, IAM change, Hosted E2E, deployment, Production Write/Pilot, retention execution, or real token/data access.

- Execution now: **NOT_RUN_EXTERNAL_AUTHORIZATION_REQUIRED**
- Actual network executions: **0**
- Synthetic only: **true**

| id | name | request | expected |
| --- | --- | --- | --- |
| HOSTED-01 | registered-app standard token | synthetic authenticated non-replay control | registered approved app/project accepted only where standard token is allowed; zero unexpected write |
| HOSTED-02 | missing token | POST /api/me/daily-check without X-Firebase-AppCheck | 401 APP_CHECK_TOKEN_MISSING; downstream write 0 |
| HOSTED-03 | invalid token | POST /api/me/daily-check with invalid synthetic literal | 401 APP_CHECK_TOKEN_INVALID; downstream write 0 |
| HOSTED-04 | valid limited-use token first consumption | getLimitedUseToken immediately before one POST /api/me/daily-check | consumption passes App Check then normal business gates; at most one authorized Legacy write |
| HOSTED-05 | consumed replay | reuse exact HOSTED-04 token | 401 APP_CHECK_REPLAY_REJECT; second downstream write 0 |
| HOSTED-06 | fresh-token logical retry | fresh limited-use token with byte-identical payload | Legacy actor/day resolution is measured; no duplicate write; mutated variant must not be declared safe without explicit business idempotency |
| HOSTED-07 | wrong project and wrong app | two variants: token minted for non-target project; token minted for non-target Web App | both 401; downstream write 0; token claims never logged |

## Preconditions

- GATE_D PASS
- separate Hosted App Check E2E authorization
- exact dedicated Pilot project/app identities
- synthetic identity only
- approved reCAPTCHA v3 configuration
- exact runtime principal verified
- EXT-009 role separately approved
- postcondition collection-count probes
## Cleanup

Revoke synthetic identities, gate OFF, remove temporary validation deployment/channel only after evidence capture; no Production Pilot deployment is implied.
