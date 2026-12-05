# HUMAN-APPROVAL-021 v1.0.0

## Actorlogy Step 2I — Pre-Production Hardening Implementation Authorization

**승인자:** 강민균
**역할:** TEAM CHIU 대표 / Actorlogy Product Owner
**승인일:** 2026-08-19 KST
**상태:** ACTIVE
**적용단계:** Step 2I — Pre-Production Hardening Implementation

## 1. 선행조건

- Step 2F Final Accepted and Frozen
- Step 2G Pre-Production Hardening Design Accepted and Frozen
- Step 2H Implementation Authorization Review Accepted and Frozen
- APHIR-001 / APHIR-0.1-DRAFT

## 2. 승인 목적

APHIR에서 ALLOW_IMPLEMENTATION_CANDIDATE 또는 NEW_FILE_CANDIDATE로
명시된 정확한 범위 안에서 Pre-Production Hardening을 구현하고
Local Firebase Emulator 및 local browser/test 환경에서 검증한다.

이번 승인은 Production Write 또는 Production Pilot 승인이 아니다.

## 3. 이번 구현의 핵심 목표

- App Check hardening
- Canonical feature gate fail-closed hardening
- Environment / Project guard hardening
- Privacy-safe security outcome logging
- Rollback / reconciliation operational boundary
- Functions Emulator security regression
- Firestore Rules default-deny regression
- Browser E2E regression where safely supported

## 4. Product Owner 결정

첫 Hardening implementation에서는 Canonical Direct Read를 열지 않는다.

ACTOR_SELF_READ = DEFER_IMPLEMENTATION
ACTOR_CROSS_USER_READ = DENY
TEAM_CHIU_PROJECT_SCOPED_READ = DEFER_IMPLEMENTATION
PRODUCTION_INDIVIDUAL_READ = DENY
RESEARCH_READ = SEPARATE_AUTHORIZATION_REQUIRED

## 5. Firestore Rules 결정

APHIR 결정:

NO_RULES_CHANGE_REQUIRED_FOR_FIRST_HARDENING

따라서 이번 Step에서는:

firestore.rules 수정 금지
storage.rules 수정 금지

현재 default-deny가 Canonical client read/write를 막는 것을
Rules Emulator Test로 입증한다.

## 6. Production Project 상태

정확한 Production Firebase Project ID는 미결정이다.

따라서:

productionProjectConfigured = false
productionPilotEligible = false
productionCanonicalWriteEligible = false

로 취급한다.

실제 Production Project ID를 코드, config 또는 allowlist에 추가하지 않는다.

## 7. Feature Gate 원칙

모든 Canonical Production 후보 Gate는 기본 OFF다.

최소:

canonicalWriteEnabled=false
canonicalReadEnabled=false
dualWriteEnabled=false
productionCanonicalWriteEnabled=false

그리고 다음은 모두 OFF로 귀결되어야 한다.

- missing config
- malformed config
- unknown environment
- missing project identity
- unapproved project
- App Check failure
- authority failure
- version mismatch

Client body/query/header/cookie/localStorage로 활성화할 수 없다.

## 8. App Check 원칙

Web/PWA + current reCAPTCHA v3 path를 기준으로 한다.

Production-candidate security path:

Missing token
→ fail closed

Invalid token
→ fail closed

Verification failure
→ fail closed

Unknown enforcement environment
→ fail closed

Malformed enforcement config
→ fail closed

Emulator:
explicit local bypass only

Production bypass fallback:
prohibited

공개 Authentication route의 기존 동작을 APHIR 승인 없이
전역적으로 변경하지 않는다.

App Check hardening은 APHIR가 승인한 exact protected/canonical boundary만 수정한다.

## 9. Environment / Project Guard

Emulator:

explicit emulator evidence
+ safe demo-* project
+ local explicit gate

미래 Production/Pilot:

실제 승인된 project identity가 필요하지만 현재 값은 미결정.

따라서 현재 implementation은 Production project가 없으면
반드시 fail closed해야 한다.

Production project guess/hardcode 금지.

## 10. Legacy Authority

Legacy Daily Check는 계속 authoritative다.

Step 2F ordering invariant 유지:

Authentication
→ Approval/Membership
→ Consent
→ Legacy Validation
→ Legacy Transaction Success
→ Canonical Candidate Sidecar

CANDIDATE_ONLY 상태는 계속 금지.

Hardening implementation이 Legacy 성공/실패 semantics를 변경하면 안 된다.

## 11. Server Authority

기존 Step 2F serverAuthorityGate는
APHIR가 READ_ONLY_FROZEN_DEPENDENCY로 분류한 경우 수정하지 않는다.

Client actor/project/role/consent authority를 신뢰하지 않는다.

## 12. Observability

새 security outcome은 closed enum metadata만 기록한다.

허용 예:

- appCheckOutcome
- environmentGuardOutcome
- projectGuardOutcome
- featureGateOutcome
- resultCode
- failureCode

금지:

- raw request
- raw answer
- UID
- actor name
- email
- phone
- body region raw value
- support note
- token

## 13. Rollback / Reconciliation

기능은 비파괴적이어야 한다.

허용:

- gate OFF
- canonical candidate stop
- structured reconciliation-required state
- privacy-safe evidence

금지:

- automatic delete
- legacy overwrite
- historical answer rewrite
- identity rewrite
- missingCode inference
- migration/backfill

## 14. 승인 파일 범위

실제 Runtime 구현 파일은 APHIR의:

IMPLEMENTATION_FILE_MATRIX.md
IMPLEMENTATION_ALLOWLIST_CANDIDATE.md

에서

ALLOW_IMPLEMENTATION_CANDIDATE
NEW_FILE_CANDIDATE

로 명시된 exact path/symbol만 허용한다.

추가 허용:

- Step 2I test files
- Step 2I emulator/rules test helpers
- docs/actorlogy/preproduction-hardening-implementation/**
- artifacts/preproduction-hardening-implementation/**
- scripts/preproduction-hardening-implementation-*.mjs
- package.json Step 2I scripts
- spec-manifest.json
- AGENTS.override.md
- CODEX_HANDOFF.md
- HUMAN-APPROVAL-021

APHIR candidate 밖 Runtime file이 필요하면 범위를 확대하지 말고 BLOCKER로 보고한다.

## 15. 수정 금지

- firestore.rules
- storage.rules
- Production Firebase config
- Production project allowlist
- Actor UI
- Staff UI
- AMR
- ACRDC
- AQD
- ARRA
- Shadow
- AWMD
- AWPIR
- APPHR
- APHIR authoritative source
- Canonical direct-read route
- Support
- Body Region ANSWERED behavior
- Production implementation_allowlist

## 16. 필수 Functions Emulator 검증

APHIR 12개 Functions Emulator Scenario를 실제 실행한다.

특히:

- emulator explicit bypass
- missing App Check production candidate reject
- invalid App Check reject
- malformed config fail closed
- missing config fail closed
- unknown environment fail closed
- wrong project fail closed
- client gate manipulation reject
- canonical default OFF
- Legacy authority preserved
- Production canonical write impossible
- Step 2F ordering invariant preserved

## 17. 필수 Rules Emulator 검증

실제 firestore.rules를 수정하지 않고 현재 default deny를 검증한다.

- unauthenticated canonical client access denied
- actor canonical direct read denied
- actor cross-user denied
- TEAM CHIU canonical direct read denied
- production role raw read denied
- unknown role denied
- client canonical write denied

## 18. Browser E2E

APHIR Browser E2E plan의 local-safe scenario를 실행한다.

UI source 변경은 금지한다.

실제 reCAPTCHA 외부 의존성 때문에 deterministic local E2E가 불가능하면
Production fallback이나 insecure bypass를 만들지 않는다.

그 경우 정확한 항목을:

BLOCKED_BY_LOCAL_APP_CHECK_TEST_ENVIRONMENT

로 보고한다.

기존 Legacy user flow 회귀는 반드시 검증한다.

## 19. 완료조건

1. APHIR exact scope 준수
2. App Check fail-closed hardening
3. Feature Gate fail-closed
4. Environment/project fail-closed
5. Production project unresolved 상태에서 Production write impossible
6. Client gate manipulation impossible
7. Legacy authority 유지
8. EWAA ordering invariant 유지
9. Rules 변경 0
10. Direct-read 활성화 0
11. Privacy-safe observability
12. Non-destructive rollback/reconciliation
13. Functions Emulator security suite PASS
14. Rules Emulator suite PASS
15. Existing Step 2F Emulator suite PASS
16. npm test PASS
17. Lint PASS
18. Frontend build PASS
19. Functions build PASS
20. Frozen stack diff 0
21. Manifest PASS
22. Production/Migration/Backfill/Deploy/Push 0

## 20. 권한 상태

본 승인으로 활성화되는 것은 Local Pre-Production Hardening Implementation뿐이다.

PREPRODUCTION HARDENING IMPLEMENTATION AUTHORIZATION = ACTIVE

다음은 계속 비활성:

PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
MIGRATION AUTHORIZATION = NOT ACTIVE
CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE
DEPLOYMENT AUTHORIZATION = NOT ACTIVE

**승인자:** 강민균
**상태:** APPROVED