# HUMAN-APPROVAL-025 v1.0.0

## Actorlogy Step 2L — Local Pilot Readiness Implementation Authorization

**승인자:** 강민균
**역할:** TEAM CHIU 대표 / Actorlogy Product Owner
**승인일:** 2026-08-30 KST
**상태:** ACTIVE

## 1. 선행조건

Step 2I:
FINAL ACCEPTED AND FROZEN

Step 2J:
ACCEPTED AND FROZEN

Step 2K:
IMPLEMENTATION AUTHORIZATION REVIEW ACCEPTED AND FROZEN

Step 2K baseline:

7b13c4a033eeb7732ba8ba724dba01a2b13daf67

Authoritative Review:

APRIR-001 / APRIR-0.1-DRAFT

## 2. 승인 목적

APRIR에서 승인 후보로 식별된 정확한 Repository Surface 내에서
Pilot Readiness의 Local Implementation을 수행한다.

이번 단계는 로컬 코드·테스트 구현만 승인한다.

Firebase Pilot Project 생성/접근,
IAM 변경,
Hosted Firebase E2E,
Deployment,
Production Write/Pilot 활성화는 승인하지 않는다.

## 3. 활성 권한

LOCAL PILOT READINESS IMPLEMENTATION AUTHORIZATION = ACTIVE

다음은 모두 NOT ACTIVE:

FIREBASE EXTERNAL CHANGE AUTHORIZATION
FIREBASE PILOT PROJECT CREATION AUTHORIZATION
FIREBASE PILOT PROJECT ACCESS AUTHORIZATION
IAM CHANGE AUTHORIZATION
HOSTED APP CHECK E2E AUTHORIZATION
DEPENDENCY UPGRADE AUTHORIZATION
PRODUCTION WRITE AUTHORIZATION
PRODUCTION PILOT AUTHORIZATION
CANONICAL PRIMARY AUTHORIZATION
MIGRATION AUTHORIZATION
BACKFILL AUTHORIZATION
DEPLOYMENT AUTHORIZATION

## 4. Open Gaps 대상

이번 Local Implementation 대상:

PILOT-GAP-002
Hosted App Check E2E
→ local harness/preconditions까지만 구현

PILOT-GAP-003
App Check Replay / Token Consumption
→ local code + emulator/synthetic validation

PILOT-GAP-004
Retention
→ local planner/dry-run/verification implementation

PILOT-GAP-005
Security Alerts
→ local event/detection/gate-action implementation

PILOT-GAP-001
Dedicated Firebase Pilot Project
→ config contract/guard까지만 구현
→ actual project creation/access 금지

PILOT-GAP-007
Dependency Advisories
→ evidence/acceptance regression only
→ dependency upgrade 금지

## 5. Pilot Envelope

Initial Pilot:

- 1 project
- maximum 20 authorized users
- Web/PWA only

Pilot 확대 금지.

## 6. Dedicated Pilot Project Local Guard

실제 Pilot Firebase Project ID는 아직 설정하지 않는다.

Local implementation은 다음 상태를 유지해야 한다.

pilotProjectConfigured = false
pilotExternalEnvironmentReady = false
hostedAppCheckE2EPassed = false
productionPilotEligible = false

Missing configuration
→ fail closed

Malformed configuration
→ fail closed

Unknown project
→ fail closed

Development/emulator project를 Pilot project로 자동 승격 금지.

Project ID guess/hardcode 금지.

## 7. App Check Replay Protection

대상 endpoint candidate:

POST /api/me/daily-check

APRIR에서 승인된 exact file/symbol만 수정한다.

Client candidate behavior:

- network attempt 직전에 limited-use token 획득
- token을 offline queue에 저장하지 않음
- token을 persistent storage에 저장하지 않음
- retry마다 fresh token 획득 후보

Backend candidate behavior:

verifyToken(token, { consume: true })

alreadyConsumed == true
→ APP_CHECK_REPLAY_REJECT

중요:

App Check token uniqueness
!=
business idempotency uniqueness

## 8. Replay / Legacy / Idempotency Invariant

다음을 유지한다.

fresh limited-use token
+ same business/logical retry state
+ same payload
→ existing logical retry behavior preserved

fresh limited-use token
+ mutated retry
→ existing conflict/rejection semantics preserved

consumed App Check token reuse
→ APP_CHECK_REPLAY_REJECT

App Check replay protection 때문에
Legacy authority 의미를 임의 변경하지 않는다.

Legacy-first invariant 유지:

Authentication
→ Approval/Membership
→ Consent
→ Legacy Validation
→ Legacy Transaction Success
→ Canonical Candidate

legacyAccepted == false
→ canonicalRecordCreated == false

CANDIDATE_ONLY = prohibited.

## 9. Legacy Business Idempotency P1

현재 active Legacy submission에 별도의 새로운
business idempotency key를 이번 단계에서 임의 도입하지 않는다.

APRIR에서 식별된 P1은 계속:

LEGACY_BUSINESS_IDEMPOTENCY_DECISION_REQUIRED

로 유지한다.

현재 actor/day uniqueness 및 기존 retry semantics를 변경하지 않는다.

새 public request contract field 추가 금지.

별도 authorization 없이는 Legacy idempotency contract를 변경하지 않는다.

## 10. App Check Activation Safety

Replay consumption implementation이 존재하더라도
현재 실제 Pilot Project / IAM / Hosted E2E가 없으므로
Production/Pilot에서 활성화될 수 없어야 한다.

최소 gate:

pilotReplayProtectionEnabled = false by default

그리고 다음 전부 충족 전에는 활성화 불가:

- approved pilot environment
- approved pilot project identity
- App Check enforcement ready
- replay IAM ready
- hosted E2E passed
- explicit server-side configuration

Client request로 활성화 불가.

## 11. SDK / Dependency Boundary

현재 pinned dependency가 필요한 limited-use token 또는
consume API를 지원하지 않는 경우:

DEPENDENCY_CAPABILITY_BLOCKER

로 중단한다.

Dependency upgrade를 임의 실행하지 않는다.

금지:

npm audit fix
npm audit fix --force
npm update
dependency version bump
package-lock dependency resolution change

Review-only script 추가 때문에 package metadata 변경이 필요한 경우도
APRIR 승인 exact scope를 따른다.

## 12. IAM

코드에는 필요한 IAM capability를 표현할 수 있으나
실제 역할 binding은 하지 않는다.

Target candidate:

roles/firebaseappcheck.tokenVerifier

실제 principal은 외부 Firebase 환경 확인 전 확정하지 않는다.

IAM_PERMISSION_MISSING
→ fail closed

IAM failure가 insecure bypass로 이어지면 안 된다.

## 13. Hosted E2E Harness

실제 Firebase Hosted E2E는 실행하지 않는다.

하지만 향후 정확한 6개 case가 실행될 수 있도록
approved test/harness/config contract를 구현할 수 있다.

HOSTED-01 valid token
HOSTED-02 missing token
HOSTED-03 invalid token
HOSTED-04 limited-use valid token
HOSTED-05 consumed-token replay
HOSTED-06 fresh-token idempotent retry

현재 결과:

NOT_RUN_EXTERNAL_AUTHORIZATION_REQUIRED

가 정상이다.

## 14. Retention Local Implementation

Policy:

actor-level operational raw Daily Check
=
project active period + 90 UTC calendar days

삭제 기준 candidate source:

server-owned production/project endedAt

이번 단계에서 허용:

- retention eligibility calculator
- classification
- dry-run planner
- resumable batch planning
- exclusion handling
- operator approval requirement
- verification receipt model
- tests

기본:

retentionExecutionEnabled = false

실제 data deletion 금지.

실제 Firebase read/write 금지.

실제 scheduled deletion deployment 금지.

## 15. Retention Exclusions

별도 분류:

- consent evidence
- security audit evidence
- legal/contract-required evidence
- de-identified aggregates
- final report artifacts

분류가 불명확하면:

OPERATOR_REVIEW_REQUIRED

자동 삭제 금지.

## 16. Security Alert Local Implementation

다음 8개 event class를 local typed/closed contract로 구현할 수 있다.

PRIVACY_BOUNDARY_VIOLATION
UNAUTHORIZED_READ_ACCEPTED
UNAUTHORIZED_WRITE_ACCEPTED
PRODUCTION_ENVIRONMENT_ESCAPE
PROJECT_ISOLATION_BYPASS
AUTHORITY_BYPASS
APP_CHECK_BYPASS
CANONICAL_LEGACY_UNEXPLAINED_DATA_LOSS

각 event에:

- detection source
- privacy-safe event payload
- severity class
- gate-off recommendation
- operator review
- Product Owner escalation

를 구현한다.

외부 monitoring provider 연결은 하지 않는다.

## 17. Alert Gate Action

Security-critical accepted breach 후보는:

CANONICAL_GATE_OFF_REQUIRED

로 분류 가능하다.

하지만 자동 destructive action 금지.

Legacy authority 유지.

External alert delivery/email/SMS/Slack/PagerDuty 등은
이번 단계 범위 밖이다.

## 18. Logging Privacy

금지:

UID
name
email
phone
token
raw request
raw questionnaire answer
support note
raw body-region value

허용:

closed security result enums
environment class
project class
contract/questionnaire version
guard outcome
replay outcome
reconciliation required

## 19. Dependency Advisories

현재 두 High:

- react-router path
- fast-xml-parser path

이번 단계에서 upgrade하지 않는다.

허용:

- exact dependency reachability regression
- build/bundle/runtime import evidence
- fixed-version documentation
- security acceptance artifact

Pilot activation 전 disposition은 별도 승인한다.

## 20. Direct Read

계속 금지:

Actor canonical direct read
Actor cross-user canonical read
TEAM CHIU canonical direct read
Production individual raw read
Research direct read

새 endpoint/rule/UI 금지.

## 21. Rules

firestore.rules 수정 금지.
storage.rules 수정 금지.

Default deny regression 유지.

## 22. Body / Support

ASDC-PHY-02 ANSWERED = BLOCKED

Support = DEFERRED

변경 금지.

## 23. Exact Runtime Scope

실제 Runtime/Test 수정은 APRIR의:

IMPLEMENTATION_FILE_MATRIX.md
IMPLEMENTATION_ALLOWLIST_CANDIDATE.md

에서 해당 Gap에 대해:

ALLOW_IMPLEMENTATION_CANDIDATE
NEW_FILE_CANDIDATE
TEST_ONLY

로 명시된 exact path/symbol만 허용한다.

범위 밖 파일이 필요하면 BLOCKER로 중단한다.

## 24. Additional Allowed Files

- docs/actorlogy/pilot-readiness-implementation/**
- artifacts/pilot-readiness-implementation/**
- scripts/pilot-readiness-implementation-*.mjs
- Step 2L approved tests/helpers
- package.json의 Step 2L local validation scripts only
- docs/actorlogy/spec-manifest.json
- AGENTS.override.md
- docs/actorlogy/CODEX_HANDOFF.md
- HUMAN-APPROVAL-025

## 25. Prohibited External Changes

금지:

- Firebase project create/delete
- Firebase console/API external change
- Web App registration
- App Check registration
- App Check enforcement change
- IAM binding
- Hosting config/deploy
- Authentication production config
- Firestore production access
- Functions deployment
- Monitoring external setup
- secret creation
- domain configuration
- Production/Pilot project IDs 저장

## 26. Required Local Tests

Replay:

- standard/default replay feature OFF
- valid local limited-token test seam
- consumed token rejected
- missing token rejected under replay-required candidate
- invalid token rejected
- IAM failure fail closed
- unknown env fail closed
- wrong project fail closed
- client activation spoof rejected

Retry:

- fresh token + same logical retry preserved
- fresh token + mutated retry rejected according to existing semantics
- offline queue stores no App Check token
- every network retry acquires fresh candidate token

Retention:

- endedAt + 90 UTC date
- before eligibility dry-run no-delete
- eligible record classification
- excluded class preserved
- unknown class operator review
- execution default OFF
- receipt deterministic

Alerts:

- exactly 8 security-critical event classes
- PII-free payload
- gate-off classification
- no external delivery
- no destructive action

## 27. Required Regression

- Step 2I Functions emulator suite
- Step 2I Rules emulator suite
- Step 2F 38 scenario regression
- EWAA-001
- Idempotency regression
- Unit
- Lint
- Frontend build
- Functions build
- Frozen canonical validators

Historical validators pinned before Step 2L may naturally reject
authorized Step 2L changes.

Do not weaken them.

Use Step 2L exact-scope validator + direct Git diff/hash audit.

## 28. Browser Tests

Local deterministic Web/PWA tests는 실행한다.

실제 Hosted Firebase/App Check environment가 필요한 6개 case는:

NOT_RUN_EXTERNAL_AUTHORIZATION_REQUIRED

로 기록한다.

insecure bypass 추가 금지.

## 29. Completion Gate

다음이 모두 만족되어야 한다.

- APRIR exact scope 준수
- replay implementation default OFF
- consumed token handling implemented locally
- no token persisted in offline queue
- retry token refresh behavior tested
- IAM failure fail closed
- Production project unresolved => activation impossible
- retention execution default OFF
- no actual deletion
- 8 alerts implemented locally
- no external alert delivery
- dependency versions unchanged
- Legacy semantics preserved
- CANDIDATE_ONLY 0
- direct read 0
- Rules diff 0
- UI unauthorized diff 0
- frozen source diff 0
- Firebase external access 0
- IAM changes 0
- npm test PASS
- lint PASS
- frontend build PASS
- functions build PASS
- Manifest PASS

## 30. Final Status

PASS일 경우:

STEP 2L LOCAL PILOT READINESS IMPLEMENTATION PASS

ELIGIBLE FOR LOCAL PILOT READINESS ACCEPTANCE AUDIT

다음은 계속 NOT ACTIVE:

FIREBASE EXTERNAL CHANGE AUTHORIZATION
HOSTED APP CHECK E2E AUTHORIZATION
PRODUCTION WRITE AUTHORIZATION
PRODUCTION PILOT AUTHORIZATION
DEPLOYMENT AUTHORIZATION

**승인자:** 강민균
**상태:** APPROVED