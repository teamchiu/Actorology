# HUMAN-APPROVAL-023 v1.0.0

## Actorlogy Step 2J — Pilot Readiness Gap-Closure Review

**승인자:** 강민균
**역할:** TEAM CHIU 대표 / Actorlogy Product Owner
**승인일:** 2026-08-19 KST
**상태:** ACTIVE
**적용단계:** Step 2J Pilot Readiness Gap-Closure Review

## 1. 선행조건

STEP 2I FINAL ACCEPTED AND FROZEN

Step 2I accepted implementation:
defee8895f7f0d65589a1acec0e2587b3d57fa94

Step 2I acceptance audit:
e9c190d60023148526ae4df501df2ed589193185

## 2. 목적

Production Pilot authorization review 이전에 남은 운영·보안·환경 결정을
닫고 필요한 구현/검증 작업을 정확히 분리한다.

이번 단계는 Production Pilot 또는 Deployment 승인이 아니다.

## 3. Initial Pilot Envelope

초기 Pilot 계획 범위:

projectCount = 1

maximumAuthorizedUsers = 20

clientPlatform = WEB_PWA_ONLY

networkExposure = PUBLIC_HTTPS

nativeIOSAndroid = OUT_OF_SCOPE

multipleProjectPilot = OUT_OF_SCOPE_FOR_INITIAL_PILOT

향후 확대는 별도 승인 필요.

## 4. Access Policy

ACTOR_SELF_CANONICAL_DIRECT_READ = OFF

ACTOR_CROSS_USER_READ = DENY

TEAM_CHIU_CANONICAL_DIRECT_READ = OFF

PRODUCTION_INDIVIDUAL_RAW_READ = DENY

RESEARCH_READ = SEPARATE_AUTHORIZATION_REQUIRED

Canonical direct-read는 Pilot 최초 범위에 포함하지 않는다.

## 5. Body / Support

ASDC-PHY-02 ANSWERED = BLOCKED

Support operational event = DEFERRED

둘 모두 최초 Pilot에서 활성화하지 않는다.

## 6. App Check Provider

현재 Web/PWA App Check baseline:

reCAPTCHA v3

이번 Review에서는 provider migration 구현을 승인하지 않는다.

reCAPTCHA Enterprise migration은:

RECOMMENDED_FUTURE_HARDENING

으로 기록한다.

Pilot blocker 여부는 실제 hosted App Check E2E와 security review 증거로 판정한다.

## 7. App Check Replay Policy Candidate

일반 API 요청:

STANDARD_APP_CHECK_TOKEN

Daily Check write endpoint:

POST /api/me/daily-check

target policy:

LIMITED_USE_TOKEN_WITH_SERVER_CONSUMPTION_CANDIDATE

목표:

한 번 소비된 App Check token의 재사용 요청을 DENY.

단 실제 구현은 별도 승인 전까지 금지한다.

필수 검토:

- Web limited-use token acquisition
- backend Node token consumption
- already-consumed handling
- retry semantics
- offline queue semantics
- idempotency interaction
- latency
- failure contract
- emulator/staging test strategy

Policy final status:

PENDING_IMPLEMENTATION_AND_HOSTED_E2E

## 8. Production/Pilot Firebase Project

Initial Pilot은 기존 development/emulator project와 분리된
전용 Firebase project를 사용해야 한다.

이번 Review에서는 실제 Project ID를 추측하거나 생성하지 않는다.

필수 상태:

DEDICATED_PILOT_PROJECT_REQUIRED

Exact Project ID:

PRODUCT_OWNER_CONFIGURATION_REQUIRED

Project ID가 확정되기 전:

PRODUCTION_PILOT_ELIGIBLE = false

## 9. Retention Product Policy

초기 Pilot의 actor-level Daily Check 원자료는:

PROJECT_ACTIVE_PERIOD
+
90_DAYS_POST_PROJECT

를 기본 운영 retention 후보로 한다.

90일 이후:

raw actor-level operational record의 삭제 또는 비식별화 절차를 수행해야 한다.

단 다음은 별도 분류한다.

- consent evidence
- security audit evidence
- legally required records
- de-identified aggregate/final report

법적 또는 계약상 별도 보존 의무가 있다면 해당 요구가 우선하며
Production Pilot 전에 별도 privacy/legal validation을 완료한다.

본 Review에서는 destructive cleanup을 구현하지 않는다.

## 10. Security Alert Thresholds

정량 baseline이 없는 초기 Pilot에서 임의 traffic-rate threshold를 만들지 않는다.

대신 security-critical event는 count-based threshold를 사용한다.

다음은 1 event 즉시 escalation:

PRIVACY_BOUNDARY_VIOLATION
UNAUTHORIZED_READ_ACCEPTED
UNAUTHORIZED_WRITE_ACCEPTED
PRODUCTION_ENVIRONMENT_ESCAPE
PROJECT_ISOLATION_BYPASS
AUTHORITY_BYPASS
APP_CHECK_BYPASS
CANONICAL_LEGACY_UNEXPLAINED_DATA_LOSS

Action:

CANONICAL_GATE_OFF_CANDIDATE
INCIDENT_REVIEW_REQUIRED
PRODUCT_OWNER_ESCALATION_REQUIRED

Traffic-rate/App Check rejection-rate/latency threshold:

MONITOR_ONLY_UNTIL_BASELINE

수치 threshold는 Pilot telemetry baseline 확보 후 별도 결정한다.

## 11. Dependency Advisory Policy

자동 npm audit fix 금지.

각 advisory:

- package
- severity
- direct/transitive
- runtime/dev
- reachable pilot path
- exploit precondition
- fixed version availability
- upgrade impact
- disposition

으로 분류한다.

Pilot entry rule:

Critical reachable runtime advisory
=> BLOCK

High reachable runtime advisory
=> BLOCK unless remediated

High advisory with demonstrated non-reachable pilot path
=> SECURITY_REVIEW_ACCEPTANCE_REQUIRED

Moderate/Low
=> documented remediation plan permitted

## 12. External App Check Browser E2E

현재 local blocked 3개는 Pilot 전 반드시 닫아야 한다.

실제 Web/PWA hosted test environment에서:

- valid App Check
- missing App Check
- invalid App Check

최소 세 가지를 검증한다.

Production user data 사용 금지.

Synthetic pilot/staging identity만 사용한다.

결과가 없으면:

PRODUCTION_PILOT_ELIGIBLE=false

## 13. Deployment/Pilot Preconditions

Production Pilot Authorization Review 전에 최소:

1. dedicated Pilot Firebase project ID 확정
2. App Check hosted Browser E2E PASS
3. replay policy implementation decision
4. replay/idempotency/offline retry interaction 검증
5. dependency advisory review 완료
6. retention implementation/runbook 설계
7. security-critical alerts 구현 설계
8. rollback owner 지정
9. reconciliation owner 지정
10. Pilot users <=20
11. Pilot project =1
12. Production direct read OFF
13. Body blocked
14. Support deferred
15. Product Owner explicit approval

## 14. 승인 범위

허용:

- review/design
- source read-only inventory
- Firebase official behavior documentation
- package advisory review
- Pilot configuration requirements
- retention policy documentation
- alert policy documentation
- replay protection design
- hosted E2E plan
- dependency remediation plan
- docs/artifacts/scripts for review validation
- Manifest
- local review-only commit

## 15. 금지

- Production Firebase project access
- Production project creation
- Production project ID hardcode
- App Check replay implementation
- dependency upgrade
- npm audit fix
- Runtime 변경
- Rules 변경
- UI 변경
- Production Write
- Pilot activation
- Migration
- Backfill
- Deployment
- Push
- PR
- Merge

## 16. 권한 상태

PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
MIGRATION AUTHORIZATION = NOT ACTIVE
CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE
DEPLOYMENT AUTHORIZATION = NOT ACTIVE

**승인자:** 강민균
**상태:** APPROVED