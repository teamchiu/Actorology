# App Check External Configuration Scope

AFECR-001 / AFECR-0.1-DRAFT / parent APRIR-0.1-DRAFT

Correction authority: HUMAN-APPROVAL-028 / baseline 14a1e5cb64e0c63b96214ddd14041920f5b82d7e

Status: **FIREBASE_PILOT_EXTERNAL_CHANGE_AUTHORIZATION_REVIEW**

Review date: 2026-09-02

> REVIEW ONLY. This document authorizes no Firebase/GCP access or mutation, IAM change, Hosted E2E, deployment, Production Write/Pilot, retention execution, or real token/data access.

## Official Semantics

| topic | finding | url | verifiedOn |
| --- | --- | --- | --- |
| WEB_LIMITED_USE_TOKEN | getLimitedUseToken(appCheck) returns limited-use tokens intended for non-Firebase backends protected with replay protection; replay protection is beta. | https://firebase.google.com/docs/app-check/web/custom-resource | 2026-09-01 |
| BACKEND_CONSUMPTION | Node Admin verifyToken(token, { consume: true }) consumes a token; alreadyConsumed must be checked and rejected by application code; omitting consume neither consumes nor checks prior consumption; consumption adds a network round trip. | https://firebase.google.com/docs/app-check/custom-resource-backend | 2026-09-01 |
| APP_CHECK_TOKEN_VERIFIER_ROLE | roles/firebaseappcheck.tokenVerifier grants firebaseappcheck.appCheckTokens.verify and is the narrow App Check token verification role. | https://firebase.google.com/docs/projects/iam/roles-predefined-product#firebase_app_check_roles | 2026-09-01 |
| APP_CHECK_METRICS_BOUNDARY | Custom-backend replay protection requires an operator-owned monitoring solution; Firebase replay metrics are not supplied for custom backends. | https://firebase.google.com/docs/app-check/monitor-metrics | 2026-09-01 |

## External Candidate Rows

| id | gate | resource | purpose | exactCandidate | classification | operator | preconditions | validation | rollback | reversible | authority |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| EXT-008 | GATE_C | APP_CHECK_WEB_REGISTRATION_RECAPTCHA_V3 | attest approved Web App and mint standard/limited-use tokens | approved Web App plus reCAPTCHA v3 site key; enforcement/activation separately gated | PUBLIC_CLIENT_CONFIG | AUTHORIZED_CLOUD_ADMIN | GATE_B PASS; approved Web App and synthetic origin candidate; provider terms/quota/cost accepted | HOSTED-01..07 and provider metrics | Pilot gate OFF first; then disable provider/enforcement only under incident runbook | true | NOT_ACTIVE |
| EXT-009 | GATE_C | APP_CHECK_TOKEN_VERIFIER_IAM_BINDING | allow Gen2 runtime to consume limited-use tokens | roles/firebaseappcheck.tokenVerifier on ${PROJECT_NUMBER}-compute@developer.gserviceaccount.com after actual principal verification | IAM_BINDING | AUTHORIZED_IAM_ADMIN | GATE_B PASS; actual Gen2 service account confirmed; exact least-privilege IAM principal and role confirmed | HOSTED-04/05 plus IAM-denied 503 zero-write control | Pilot gate OFF; remove exact binding; re-run denied control | true | NOT_ACTIVE |

The existing local implementation remains default-OFF and cannot be activated by client configuration. reCAPTCHA v3 is the current provider candidate; Enterprise migration is outside scope.
