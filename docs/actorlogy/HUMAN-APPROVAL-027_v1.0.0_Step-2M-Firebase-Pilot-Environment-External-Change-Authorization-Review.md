# HUMAN-APPROVAL-027 v1.0.0

## Actorlogy Step 2M
## Firebase Pilot Environment External Change Authorization Review

**승인자:** 강민균
**역할:** TEAM CHIU 대표 / Actorlogy Product Owner
**승인일:** 2026-09-01 KST
**상태:** ACTIVE
**적용단계:** Step 2M External Change Authorization Review

---

## 1. 선행조건

Step 2L Local Pilot Readiness Implementation:
FINAL ACCEPTED AND FROZEN

Step 2L implementation:
74cf9aead241a9315bd72df1c91df334491b1c06

Step 2L acceptance baseline:
0fec12a33177ab1f5d2e8070b5b88f8a277b7e8d

APRIR-001:
FROZEN

Step 2M branch는 Step 2L acceptance baseline에서 시작한다.

---

## 2. 목적

실제 Firebase Pilot 환경을 생성하거나 변경하기 전에
모든 외부 Cloud change를 exact resource / principal / order /
precondition / rollback / evidence 단위로 확정한다.

이번 단계는 REVIEW ONLY다.

실제 Firebase Project 생성,
Firebase API/Console write,
IAM binding,
Hosted deployment,
App Check registration/enforcement,
Production/Pilot Write는 승인하지 않는다.

---

## 3. 권한 상태

다음은 모두 false / NOT ACTIVE:

firebaseExternalChangeAuthorized
firebasePilotProjectCreationAuthorized
firebasePilotProjectAccessAuthorized
iamChangeAuthorized
appCheckExternalChangeAuthorized
hostedAppCheckE2EAuthorized
hostingDeploymentAuthorized
functionsDeploymentAuthorized
monitoringExternalChangeAuthorized
productionWriteAuthorized
productionPilotAuthorized
canonicalPrimaryAuthorized
migrationAuthorized
backfillAuthorized
deploymentAuthorized

---

## 4. Initial Pilot Envelope

Initial Pilot:

projectCount = 1
maximumAuthorizedUsers = 20
client = WEB_PWA_ONLY
network = PUBLIC_HTTPS

Native iOS/Android:
OUT_OF_SCOPE

Multi-project Pilot:
OUT_OF_SCOPE

범위 확대는 별도 승인 필요.

---

## 5. Step 2M Review Domains

반드시 다음을 독립 change domain으로 분리한다.

EXT-001
Dedicated Firebase Pilot Project

EXT-002
Firebase Web App / Hosting identity

EXT-003
Firebase Authentication configuration

EXT-004
Firestore Pilot configuration

EXT-005
Cloud Functions Gen2 configuration

EXT-006
App Check Web provider registration

EXT-007
App Check enforcement configuration

EXT-008
Replay Token IAM binding

EXT-009
Hosted Synthetic E2E deployment/execution

EXT-010
Security monitoring / alert external integration

EXT-011
Retention operational integration

각 domain에 exact prerequisite와 rollback을 기록한다.

---

## 6. Pilot Project Identity

전용 Pilot Firebase Project를 사용한다.

Development/emulator project를 Pilot로 승격하지 않는다.

실제 Project ID는 현재 확정하지 않는다.

이번 Review에서 정의:

- naming requirements
- permitted naming candidates/pattern
- region requirements
- environment classification
- project-number resolution procedure
- Web App ID resolution procedure
- ownership
- billing prerequisite
- project lifecycle
- decommission procedure

Project ID availability를 추측하지 않는다.

상태:

PILOT_PROJECT_ID
= PRODUCT_OWNER_CONFIGURATION_REQUIRED

실제 생성 전 별도 Product Owner approval 필요.

---

## 7. Region

현재 Functions runtime의 frozen target은:

asia-northeast3

이다.

Step 2M에서 확인:

- Functions region
- Firestore location compatibility
- Hosting requirements
- App Check geography implications
- latency implications

Repository frozen runtime과 다른 region을 임의 선택하지 않는다.

Location은 생성 후 변경이 불가능하거나 비용이 큰 resource가 있으므로
actual creation authorization 전에 명시적으로 고정해야 한다.

---

## 8. Functions Generation / Service Account

Repository evidence:

Firebase Functions Gen2
firebase-functions/v2/https
onRequest

명시적 service account가 존재하는지 다시 확인한다.

없다면 expected default candidate:

${PROJECT_NUMBER}-compute@developer.gserviceaccount.com

단 actual principal은 Project Number가 확정된 후에만 최종 결정한다.

현재:

IAM_PRINCIPAL
= UNRESOLVED_UNTIL_PILOT_PROJECT_CREATED_OR_RESOLVED

---

## 9. Replay IAM Requirement

App Check replay token consumption 후보에는:

roles/firebaseappcheck.tokenVerifier

가 필요하다.

Step 2M에서는 다음만 설계한다.

- target principal
- exact role
- grant scope
- least-privilege justification
- who grants
- who verifies
- rollback
- IAM evidence
- permission-denied test

실제 IAM binding 금지.

App Check Admin 같은 더 넓은 role을 대체로 부여하지 않는다.

---

## 10. App Check Provider

Initial Pilot candidate:

ReCaptchaV3Provider

상태:

KEEP_V3_FOR_INITIAL_PILOT_CANDIDATE

실제 App Check Web App registration 및 site key 설정은
별도 External Change Authorization 전까지 금지한다.

reCAPTCHA Enterprise:

RECOMMENDED_REEVALUATION_BEFORE_SCALE

Hosted security evidence가 v3를 부적합하게 만들면:

UPGRADE_BEFORE_PILOT_REQUIRED

로 변경할 수 있다.

---

## 11. App Check Replay

Pilot candidate endpoint:

POST /api/me/daily-check

Client:

getLimitedUseToken()

Backend:

verifyToken(token, { consume: true })

alreadyConsumed == true
→ APP_CHECK_REPLAY_REJECT

Replay protection은 beta 특성과 latency impact를
Pilot readiness evidence에 남긴다.

Actual replay activation은 Step 2M에서 금지.

---

## 12. Wrong-Project Token

Hosted E2E에 반드시 포함할 future security case:

App Check token from non-approved Firebase project/app
→ DENY

Server project/environment guard
+
App Check audience/app identity validation evidence

를 함께 검증한다.

Wrong-project token acceptance는 Pilot P0 blocker다.

---

## 13. Hosted E2E

현재 Local Harness:

HOSTED-01
Valid standard App Check

HOSTED-02
Missing App Check

HOSTED-03
Invalid App Check

HOSTED-04
Valid limited-use token

HOSTED-05
Consumed token replay

HOSTED-06
Fresh limited-use token + retry

추가 mandatory security case:

HOSTED-07
Wrong-project / wrong-app token

Hosted E2E 실제 실행은 별도 authorization에서만 수행한다.

Step 2M에서는 exact:

- environment
- synthetic actor
- synthetic project
- URL
- deployment commit
- expected status
- expected storage effect
- cleanup
- evidence

contract를 작성한다.

---

## 14. Hosted E2E Data Policy

Hosted E2E는 synthetic identity/data only.

금지:

- 실제 배우
- 실제 작품
- 실제 촬영정보
- 실제 support note
- 실제 body response
- 실제 production record

Hosted E2E용 synthetic dataset은
별도 prefix/project identity를 사용한다.

---

## 15. Deployment Boundary

Hosted E2E를 위해 필요한 future deployment와
Production Pilot deployment를 동일 authorization으로 취급하지 않는다.

분리:

HOSTED_SYNTHETIC_VALIDATION_DEPLOYMENT

vs

PRODUCTION_PILOT_DEPLOYMENT

Hosted E2E PASS가 Production Pilot Deploy 권한을 자동 부여하지 않는다.

---

## 16. authoritative endedAt

Retention policy는:

project active period + 90 UTC calendar days

이다.

하지만 Production/Pilot 전에 다음을 확정해야 한다.

- actual authoritative source path
- exact field
- type
- writer authority
- timezone semantics
- correction authority
- null behavior
- project reopened behavior
- erroneous endedAt behavior

현재 candidate:

productions/{productionId}.endedAt

Repository/data model에서 실제 authoritative source임을
read-only로 확인한다.

확인되지 않으면:

RETENTION_ENDED_AT_AUTHORITY_BLOCKER

로 남긴다.

추측해서 확정하지 않는다.

---

## 17. Retention Disposition

각 record class의 final disposition을 작성한다.

Operational raw Daily Check:
DELETE_OR_DEIDENTIFY_AFTER_PROJECT_PLUS_90_DAYS

Consent evidence:
SEPARATE_RETENTION_POLICY_REQUIRED

Security audit evidence:
SEPARATE_SECURITY_RETENTION_POLICY_REQUIRED

Legal/contract evidence:
LEGAL_OR_CONTRACT_POLICY_GOVERNS

De-identified aggregate:
RETENTION_ALLOWED_SUBJECT_TO_PRIVACY_POLICY

Final report:
PRODUCT_POLICY_REQUIRED

Unknown:
OPERATOR_REVIEW_REQUIRED

아직 destructive execution 금지.

---

## 18. Retention External Operation

실제 삭제/비식별화 실행은
Pilot activation과 분리된 별도 authorization 대상으로 유지한다.

이번 Review에서는:

- dry-run evidence
- operator approval
- affected count
- exclusion count
- execution plan
- receipt
- post-run verification
- recovery/escalation

을 정의한다.

자동 unconditional delete 금지.

---

## 19. Security Monitoring

Local security event contract 8개를
future Cloud Monitoring/Logging 또는 승인된 external monitoring에
어떻게 연결할지 exact design한다.

반드시:

- event source
- logging sink/source
- metric/filter candidate
- alert candidate
- no-PII requirement
- operator destination
- Product Owner escalation
- canonical gate-off procedure
- false-positive review
- incident evidence

를 작성한다.

Step 2M에서 monitoring resource 생성 금지.

---

## 20. Critical Alert Policy

아래 event는 1회 acceptance만으로도 incident review 대상:

PRIVACY_BOUNDARY_VIOLATION
UNAUTHORIZED_READ_ACCEPTED
UNAUTHORIZED_WRITE_ACCEPTED
PRODUCTION_ENVIRONMENT_ESCAPE
PROJECT_ISOLATION_BYPASS
AUTHORITY_BYPASS
APP_CHECK_BYPASS
CANONICAL_LEGACY_UNEXPLAINED_DATA_LOSS

Action candidate:

CANONICAL_GATE_OFF_REQUIRED
OPERATOR_REVIEW_REQUIRED
PRODUCT_OWNER_ESCALATION_REQUIRED

외부 alert delivery 구현은 Step 2M에서 하지 않는다.

---

## 21. Reconciliation Ownership

최종 역할을 문서화한다.

Detection Owner:
SYSTEM_OPERATOR

Technical Gate-off:
SYSTEM_OPERATOR

Operational Reconciliation Review:
TEAM_CHIU_LEAD

Restart / Pilot Approval:
PRODUCT_OWNER

Data destructive action:
SEPARATE_AUTHORIZATION_REQUIRED

---

## 22. Dependency Security Gate

현재 audit advisory snapshot이 변동 가능함을 전제로 한다.

Step 2M에서 read-only 재검증 가능.

각 High/Critical에:

- exact advisory
- dependency path
- installed version
- fixed version
- direct/transitive
- runtime/dev
- actual Pilot path reachability
- exploit prerequisite
- bundle/deployed-functions presence
- remediation candidate
- regression burden
- disposition

을 기록한다.

Pilot Hosted Deployment Gate:

reachable Critical
→ BLOCK

reachable High
→ BLOCK

non-reachable High
→ explicit SECURITY_ACCEPTANCE_REQUIRED
   또는 remediation before Pilot

현재 root/functions 숫자만으로 security acceptance하지 않는다.

advisory별 판정이 필요하다.

npm audit fix/update/upgrade 금지.

---

## 23. Legacy Business Idempotency P1

현재 상태:

LEGACY_BUSINESS_IDEMPOTENCY_DECISION_REQUIRED

Step 2M에서는 다음을 조사한다.

- current Legacy actor/day uniqueness
- exact retry behavior
- simultaneous retry behavior
- network timeout ambiguity
- client offline retry behavior
- duplicate create response
- canonical idempotency interaction

그리고 Pilot 전 다음 중 하나를 권고한다.

A.
EXPLICIT_LEGACY_BUSINESS_IDEMPOTENCY_REQUIRED_BEFORE_PILOT

B.
CURRENT_ACTOR_DAY_UNIQUENESS_ACCEPTABLE_FOR_LIMITED_PILOT
WITH_DOCUMENTED_LIMITATIONS

임의 결정하지 말고 evidence 기반으로 recommendation을 작성한다.

Product Owner final decision은 별도 승인 가능.

---

## 24. Direct Read

계속:

ACTOR_SELF_CANONICAL_DIRECT_READ = OFF
ACTOR_CROSS_USER_READ = DENY
TEAM_CHIU_CANONICAL_DIRECT_READ = OFF
PRODUCTION_INDIVIDUAL_RAW_READ = DENY
RESEARCH_READ = SEPARATE_AUTHORIZATION_REQUIRED

Pilot 환경 생성 때문에 read permission을 열지 않는다.

---

## 25. Firestore Rules

현재 default deny 유지.

Step 2M에서는 actual Rules 변경을 승인하지 않는다.

Hosted E2E가 필요한 Server/Admin SDK path는
Client Rules allow를 요구하지 않아야 한다.

Rules 변경 필요 판정이 나오면:

RULES_CHANGE_BLOCKER_REQUIRES_SEPARATE_AUTHORIZATION

---

## 26. Body / Support

ASDC-PHY-02 ANSWERED = BLOCKED

Support = DEFERRED

유지.

---

## 27. Secrets / Configuration

Future external configuration을 분류한다.

PUBLIC_CLIENT_CONFIG
SERVER_NON_SECRET_CONFIG
SERVER_SECRET
IAM_BINDING
FIREBASE_RESOURCE_IDENTITY

각 값에:

- location
- source
- who sets
- who reads
- client exposure allowed?
- log exposure allowed?
- rotation/change process
- rollback

를 정의한다.

Secret을 repository에 커밋하는 설계 금지.

---

## 28. External Change Ordering

Future execution order를 exact sequence로 작성한다.

각 단계는 previous PASS evidence 없이는 다음 단계 금지.

최소:

1. Pilot Project identity approval
2. Firebase project creation
3. Web App registration
4. Authentication configuration
5. Firestore configuration
6. Functions/Hosting environment preparation
7. App Check registration
8. Gen2 service-account resolution
9. tokenVerifier IAM binding
10. synthetic deployment
11. hosted App Check enforcement verification
12. HOSTED-01~07
13. security monitoring verification
14. rollback test
15. external environment acceptance audit

순서는 Repository/Firebase reality에 따라 수정 가능하나
dependency를 명확히 기록한다.

---

## 29. Stop Conditions

Future external change execution 중 다음 발생 시 즉시 STOP:

- unexpected project identity
- unexpected billing/account
- unexpected region/location
- service account mismatch
- IAM privilege broader than approved
- App Check provider mismatch
- App Check bypass
- wrong-project token accepted
- Rules unexpectedly permissive
- real user data exposure
- actual production project contacted
- deployment target ambiguity
- critical/high reachable security advisory discovered
- rollback procedure unavailable

---

## 30. External Change Matrix

Authoritative matrix를 작성한다.

각 row:

changeId
gapId
resource
exactAction
requiredInput
expectedOutput
precondition
principal
requiredIAM
dataRisk
securityRisk
reversible
rollback
validation
evidence
stopCondition
authorizationRequired

---

## 31. External Change Allowlist Candidate

작성:

allowedProjectOperations
allowedFirebaseOperations
allowedAppCheckOperations
allowedIAMOperations
allowedDeploymentOperations
allowedMonitoringOperations
allowedHostedE2EOperations

모두 candidate only.

이번 Review에서는 실제 활성화하지 않는다.

---

## 32. Review Source

생성:

shared/firebase-pilot-external-change-review/
firebase-pilot-external-change-review.v0.1.json

Metadata:

reviewId = AFECR-001
reviewVersion = AFECR-0.1-DRAFT
parent = APRIR-0.1-DRAFT
status = FIREBASE_PILOT_EXTERNAL_CHANGE_AUTHORIZATION_REVIEW

모든 external/production authority flag = false.

---

## 33. 승인 작업

허용:

- Repository read-only inspection
- current Firebase official documentation verification
- dependency read-only audit
- design/review source
- external-change matrices
- validation scripts
- docs/artifacts
- Manifest
- local review-only commit

---

## 34. 수정 허용

- shared/firebase-pilot-external-change-review/**
- docs/actorlogy/firebase-pilot-external-change-review/**
- artifacts/firebase-pilot-external-change-review/**
- scripts/firebase-pilot-external-review-*.mjs
- package.json review-only scripts
- docs/actorlogy/spec-manifest.json
- AGENTS.override.md
- docs/actorlogy/CODEX_HANDOFF.md
- HUMAN-APPROVAL-027

---

## 35. Read-only

- src/**
- functions/src/**
- firestore.rules
- storage.rules
- firebase.json
- .firebaserc
- package-lock.json
- functions/package-lock.json
- existing tests
- existing validators
- Step 2L implementation
- APRR
- APRIR
- canonical frozen stack

---

## 36. 절대 금지

- firebase login/action requiring project mutation
- Firebase project creation
- Firebase console resource mutation
- Google Cloud project mutation
- IAM binding
- Hosting deployment
- Functions deployment
- App Check registration
- App Check enforcement
- actual hosted E2E
- real token acquisition
- Production/Pilot data access
- Retention execution
- Monitoring creation
- dependency upgrade
- npm audit fix
- Runtime implementation
- Rules modification
- UI modification
- Production Write
- Production Pilot
- Migration
- Backfill
- Push
- PR
- Merge
- Deploy

---

## 37. 완료조건

1. Eleven external domains mapped
2. exact external order defined
3. Project identity requirement exact
4. Region decision requirement exact
5. Gen2 principal resolution exact
6. tokenVerifier IAM exact
7. Hosted 01-07 exact
8. wrong-project token mandatory
9. endedAt authority resolved or blocker
10. retention disposition complete
11. eight alerts external mapping complete
12. reconciliation ownership complete
13. dependency advisory-by-advisory disposition
14. Legacy idempotency evidence/recommendation
15. secrets/config classification
16. stop conditions complete
17. rollback per external change
18. Runtime diff 0
19. Rules diff 0
20. Firebase config diff 0
21. UI diff 0
22. Step 2L frozen diff 0
23. Production implementation_allowlist unchanged
24. Unit/Lint/Build PASS
25. Manifest PASS
26. external Firebase/IAM/deploy access = 0

---

## 38. Final Gate

PASS 시:

STEP 2M FIREBASE PILOT ENVIRONMENT EXTERNAL CHANGE AUTHORIZATION REVIEW PASS

다음 eligibility는 Review 결과에 따라:

ELIGIBLE FOR FIREBASE PILOT ENVIRONMENT EXTERNAL CHANGE AUTHORIZATION

또는

ELIGIBLE AFTER EXTERNAL CHANGE REVIEW CORRECTIONS

또는

NOT ELIGIBLE FOR FIREBASE PILOT ENVIRONMENT CHANGE

하지만 반드시:

FIREBASE EXTERNAL CHANGE AUTHORIZATION = NOT ACTIVE
HOSTED APP CHECK E2E AUTHORIZATION = NOT ACTIVE
IAM CHANGE AUTHORIZATION = NOT ACTIVE
PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
DEPLOYMENT AUTHORIZATION = NOT ACTIVE

**승인자:** 강민균
**상태:** APPROVED