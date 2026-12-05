# HUMAN-APPROVAL-024 v1.0.0

## Actorlogy Step 2K — Pilot Readiness Implementation Authorization Review

**승인자:** 강민균
**역할:** TEAM CHIU 대표 / Actorlogy Product Owner
**승인일:** 2026-08-26 KST
**상태:** ACTIVE

## 1. 선행조건

Step 2I:
FINAL ACCEPTED AND FROZEN

Step 2J:
PILOT READINESS GAP-CLOSURE REVIEW ACCEPTED AND FROZEN

Step 2J baseline commit prefix:
2c0dc6d

Repository에서 full commit SHA를 직접 resolve하여 기록한다.

Authoritative source:
APRR-001 / APRR-0.1-DRAFT

## 2. 목적

남아 있는 Pilot-blocking 6개 gap을 실제 구현 가능한 정확한
repository surface, Firebase external configuration surface,
IAM requirement, test surface 및 operator runbook으로 변환한다.

이번 단계는 IMPLEMENTATION AUTHORIZATION REVIEW ONLY다.

실제 Runtime 구현, Firebase project 생성, App Check enforcement,
IAM 변경, dependency upgrade, deployment는 승인하지 않는다.

## 3. Open Pilot Gaps

PILOT-GAP-001
Dedicated Firebase Pilot Project

PILOT-GAP-002
Hosted App Check Browser E2E

PILOT-GAP-003
App Check Replay / Token Consumption

PILOT-GAP-004
Retention Enforcement

PILOT-GAP-005
Security Alert Implementation

PILOT-GAP-007
Dependency Advisory Remediation / Acceptance

PILOT-GAP-006 Pilot Size는 CLOSED 유지:

- 1 project
- maximum 20 authorized users
- Web/PWA only

## 4. Pilot 권한 상태

모두 false:

pilotReadinessImplementationAuthorized
productionWriteAuthorized
productionPilotAuthorized
deploymentAuthorized
migrationAuthorized
backfillAuthorized
canonicalPrimaryAuthorized
productionFirebaseAccessAuthorized
firebaseProjectCreationAuthorized
iamChangeAuthorized

## 5. Dedicated Pilot Firebase Project Review

전용 Pilot project가 필요하다.

Development/emulator project 재사용을 기본안으로 승인하지 않는다.

이번 Review에서 실제 project 생성 또는 console/API 접근은 금지한다.

정확히 설계:

- project identity source
- project number source
- Web App ID
- Hosting
- Authentication
- Firestore
- Functions
- App Check
- allowed domains
- service account
- Functions generation
- Functions region
- environment marker
- secret/config mechanism
- rollback / decommission requirements

실제 Project ID는 여전히:

PRODUCT_OWNER_CONFIGURATION_REQUIRED

## 6. App Check IAM Review

Replay protection server consumption에는 사용하는 service account에
Firebase App Check Token Verifier 역할이 필요하다.

실제 Repository에서 Functions generation과 service account 사용 방식을 조사한다.

분류:

- GEN1_DEFAULT_SERVICE_ACCOUNT
- GEN2_DEFAULT_COMPUTE_SERVICE_ACCOUNT
- EXPLICIT_SERVICE_ACCOUNT
- UNRESOLVED

정확한 IAM target은 실제 구조 확인 후에만 결정한다.

IAM 변경은 이번 단계에서 금지한다.

## 7. Hosted App Check E2E Review

현재 blocked 3개를 실제 hosted synthetic environment에서 닫기 위한
exact execution surface를 설계한다.

필수:

A. valid App Check
B. missing App Check
C. invalid App Check

Replay 구현 후보 검증 시 추가:

D. valid limited-use token
E. consumed token replay
F. fresh limited-use token + same idempotency request

Synthetic identity/data only.

실제 Firebase 접근은 이번 Review에서 금지한다.

## 8. Replay Protection Review

대상 후보 endpoint:

POST /api/me/daily-check

Web client candidate:

getLimitedUseToken()

Backend candidate:

verifyToken(token, { consume: true })

alreadyConsumed == true
→ reject candidate

중요 invariant:

App Check token uniqueness
!=
business idempotency uniqueness

fresh limited-use token
+ same idempotency key
+ same payload
→ SAME_LOGICAL_SUBMISSION

fresh limited-use token
+ same idempotency key
+ mutated payload
→ IDEMPOTENCY_CONFLICT

same consumed token
→ APP_CHECK_REPLAY_REJECT

실제 구현 금지.

## 9. Replay Failure Contract Review

다음 exact behavior를 결정 후보로 작성한다.

- token acquisition failure
- verification failure
- alreadyConsumed
- IAM permission failure
- App Check service/network failure
- retry after token failure
- offline queued Daily Check
- duplicate submission
- mutated duplicate submission

Legacy authority와 CANDIDATE_ONLY invariant를 깨지 않는 설계를 해야 한다.

## 10. Retention Implementation Review

Product policy baseline:

actor-level operational raw Daily Check
=
PROJECT_ACTIVE_PERIOD + 90 DAYS

이후:

DELETE_OR_DEIDENTIFY_REQUIRED

이번 Review에서 정확한 implementation surface를 조사한다.

후보:

- scheduled function
- operator-reviewed batch
- Firestore lifecycle mechanism if appropriate
- export/de-identification pipeline
- verification job

임의로 선택하지 말고 repository/Firebase 구조와 privacy requirement를 비교한다.

자동 destructive deletion은 implementation authorization 전 금지한다.

별도 분류:

- consent evidence
- security audit evidence
- legal/contract-required evidence
- de-identified aggregates/final report

## 11. Security Alert Implementation Review

즉시 escalation event:

PRIVACY_BOUNDARY_VIOLATION
UNAUTHORIZED_READ_ACCEPTED
UNAUTHORIZED_WRITE_ACCEPTED
PRODUCTION_ENVIRONMENT_ESCAPE
PROJECT_ISOLATION_BYPASS
AUTHORITY_BYPASS
APP_CHECK_BYPASS
CANONICAL_LEGACY_UNEXPLAINED_DATA_LOSS

각 event에:

- exact detection source
- exact logging source
- event schema
- gate action candidate
- operator owner
- Product Owner escalation
- test method

를 정의한다.

Traffic/latency percentage threshold는 계속:

MONITOR_ONLY_UNTIL_BASELINE

임의 수치 생성 금지.

## 12. Dependency Advisory Review

Step 2J evidence:

reachable Critical/High runtime = 0

non-reachable High requiring security acceptance = 2

이번 Review에서는 각 High advisory에 대해:

- dependency chain
- affected version
- fixed version
- actual import/reachable path
- exploit precondition
- production bundle presence
- Functions runtime presence
- upgrade candidate files
- compatibility risk
- test requirements
- accept vs remediate recommendation

을 작성한다.

npm audit fix 금지.
dependency upgrade 금지.

## 13. reCAPTCHA Provider

Initial Pilot candidate:

KEEP_V3_FOR_INITIAL_PILOT_CANDIDATE

유지.

reCAPTCHA Enterprise migration은 이번 구현 후보에 자동 포함하지 않는다.

다만 Hosted E2E 또는 security evidence가 v3 사용을 차단하면:

UPGRADE_BEFORE_PILOT_REQUIRED

로 재분류 가능하다.

## 14. Direct Read

계속:

ACTOR_SELF_CANONICAL_DIRECT_READ = OFF
ACTOR_CROSS_USER_READ = DENY
TEAM_CHIU_CANONICAL_DIRECT_READ = OFF
PRODUCTION_INDIVIDUAL_RAW_READ = DENY
RESEARCH_READ = SEPARATE_AUTHORIZATION_REQUIRED

새 read endpoint/rule/UI는 implementation candidate에 포함하지 않는다.

## 15. Body / Support

Body ANSWERED:
BLOCKED

Support:
DEFERRED

Pilot readiness 구현에 포함하지 않는다.

## 16. Rules

Step 2I 결정 유지:

NO_RULES_CHANGE_REQUIRED_FOR_FIRST_HARDENING

Pilot Readiness 구현에 실제 Rules 변경이 필요하다고 판단할 경우
그 이유와 exact path를 BLOCKER로 보고한다.

자동으로 허용하지 않는다.

## 17. Required Exact Inventories

반드시 조사:

- limited-use-token client acquisition exact file/symbol candidate
- API request header construction exact file/symbol
- App Check backend verification exact file/symbol
- token consumption exact middleware/location candidate
- retry/offline queue exact file/symbol
- idempotency exact file/symbol
- Functions generation
- active service account model
- Pilot configuration loading location
- security event logging location
- gate-off location
- retention job candidate location
- dependency package manifests and actual import graph
- hosted E2E candidate files/tooling

## 18. Implementation File Matrix

각 candidate:

filePath
symbol
gapId
classification
changePurpose
securityImpact
firebaseExternalChange
iamChange
requiresHostedE2E
requiresEmulator
requiresBrowserE2E
rollbackImpact

classification:

ALLOW_IMPLEMENTATION_CANDIDATE
NEW_FILE_CANDIDATE
EXTERNAL_CONFIG_CANDIDATE
IAM_CHANGE_CANDIDATE
TEST_ONLY
READ_ONLY_DEPENDENCY
PROHIBITED

## 19. External Change Matrix

Repository code와 Firebase 외부 변경을 분리한다.

각 external candidate:

resourceType
exactPurpose
requiredValue
secretOrNonSecret
whoPerforms
reversible
validation
rollback
authorizationNeeded

대상 예:

Firebase project
Web app registration
App Check registration
IAM role
Hosting target
Functions environment configuration
allowed domain

실제 변경은 하지 않는다.

## 20. Implementation Authorization Candidate

다음을 명시한다.

allowedExistingFiles
allowedExistingSymbols
allowedNewFiles
allowedTestFiles
allowedPackageChanges
allowedDependencyChanges
allowedFirebaseExternalChanges
allowedIAMChanges
prohibitedFiles
prohibitedExternalChanges

이번 Review에서는 실제 allowlist를 활성화하지 않는다.

## 21. Threat / Gap Traceability

6개 open gap 각각을:

gap
threats
candidate control
code surface
external Firebase surface
IAM requirement
test
remaining risk
authorization

에 연결한다.

## 22. 승인된 작업

- local review branch
- repository read-only inspection
- official Firebase behavior documentation
- dependency read-only inspection
- review JSON/docs/scripts
- deterministic review validators
- Manifest registration
- local review-only commit

## 23. 수정 허용

- shared/pilot-readiness-implementation-review/**
- docs/actorlogy/pilot-readiness-implementation-review/**
- artifacts/pilot-readiness-implementation-review/**
- scripts/pilot-readiness-impl-review-*.mjs
- package.json의 review-only scripts
- docs/actorlogy/spec-manifest.json
- AGENTS.override.md
- docs/actorlogy/CODEX_HANDOFF.md
- HUMAN-APPROVAL-024

## 24. Read-only

- functions/src/**
- src/**
- firestore.rules
- storage.rules
- firebase.json
- .firebaserc
- package-lock.json
- existing tests
- existing validators
- Step 2I frozen runtime
- APRR
- frozen canonical stack

## 25. 절대 금지

- Runtime implementation
- App Check consume implementation
- getLimitedUseToken implementation
- Firebase project creation
- Firebase console/API production access
- IAM modification
- App Check registration/enforcement change
- Hosting deployment
- Rules change
- dependency upgrade
- npm audit fix
- retention deletion
- scheduled deletion deployment
- alert deployment
- UI change
- Production Write
- Production Pilot
- Migration
- Backfill
- Deploy
- Push
- PR
- Merge

## 26. 완료조건

1. 6 open gaps fully mapped
2. exact repository implementation surface
3. exact external Firebase change surface
4. exact IAM requirement
5. replay/idempotency interaction frozen
6. offline/retry behavior mapped
7. Hosted App Check E2E plan exact
8. retention implementation candidate exact
9. alert implementation candidate exact
10. dependency dispositions exact
11. direct read remains OFF
12. Rules unchanged
13. Runtime unchanged
14. UI unchanged
15. APRR unchanged
16. frozen stack unchanged
17. Production implementation allowlist unchanged
18. Unit/Lint/Build PASS
19. Manifest PASS
20. Firebase/Production access 0

## 27. Final Gate

PASS일 경우:

STEP 2K PILOT READINESS IMPLEMENTATION AUTHORIZATION REVIEW PASS

다음:

ELIGIBLE FOR PILOT READINESS IMPLEMENTATION AUTHORIZATION

단:

PILOT READINESS IMPLEMENTATION AUTHORIZATION = NOT ACTIVE
PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
DEPLOYMENT AUTHORIZATION = NOT ACTIVE

**승인자:** 강민균
**상태:** APPROVED