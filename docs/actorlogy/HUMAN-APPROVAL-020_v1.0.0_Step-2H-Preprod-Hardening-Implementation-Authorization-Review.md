# HUMAN-APPROVAL-020 v1.0.0

## Actorlogy Step 2H — Pre-Production Hardening Implementation Authorization Review

**승인자:** 강민균
**역할:** TEAM CHIU 대표 / Actorlogy Product Owner
**승인일:** 2026-08-19 KST
**상태:** ACTIVE
**적용단계:** Step 2H — Implementation Authorization Review
**선행조건:** Step 2G Pre-Production Hardening Design Review Accepted and Frozen

## 1. 목적

APPHR-0.1-DRAFT를 실제 Repository 구조와 대조하여,
향후 Pre-Production Hardening 구현에서 변경 가능한 정확한
파일·함수·Rules·App Check·Test Surface를 확정한다.

이번 단계는 구현 승인이 아니다.

## 2. Product Owner 범위 결정

첫 Hardening Implementation 후보에서는 다음을 우선한다.

- App Check fail-closed hardening
- Production canonical feature gate fail-closed hardening
- Environment / Project guard
- Server authority boundary preservation
- Security event / privacy-safe audit hardening
- Emulator integration coverage
- Firestore Rules security regression coverage
- Browser E2E hardening plan
- Rollback / reconciliation operational implementation boundary

첫 구현 후보에서는 다음을 열지 않는다.

- Canonical client direct read
- Actor canonical self-read
- TEAM CHIU canonical direct read
- Production individual raw-response read
- Research read
- Body Region ANSWERED
- Support operational event

## 3. Direct Read 상태

이번 Review의 implementation baseline:

ACTOR_SELF_READ = DEFER_IMPLEMENTATION
ACTOR_CROSS_USER_READ = DENY
TEAM_CHIU_PROJECT_SCOPED_READ = DEFER_IMPLEMENTATION
PRODUCTION_INDIVIDUAL_READ = DENY
RESEARCH_READ = SEPARATE_AUTHORIZATION_REQUIRED

APPHR의 ALLOW_CANDIDATE는 구현 승인으로 해석하지 않는다.

## 4. Rules 원칙

Canonical server write는 Admin SDK authority이므로,
직접 client read/write를 열지 않는 첫 Hardening 후보에서는
새 Canonical allow rule이 필요하지 않을 수 있다.

따라서 실제 Repository 분석 후 다음 중 하나로 판정한다.

- NO_RULES_CHANGE_REQUIRED_FOR_FIRST_HARDENING
- EXPLICIT_DENY_HARDENING_CANDIDATE
- RULES_CHANGE_REQUIRED

불필요한 allow rule을 만들지 않는다.

## 5. 승인된 작업

- 별도 Local Review Branch
- App Check source/config read-only inventory
- Feature gate source read-only inventory
- Environment/project guard inventory
- Firestore Rules read-only inventory
- Exact Functions symbols inventory
- Exact Test Surface inventory
- Implementation File Matrix
- Proposed App Check change set
- Proposed fail-closed gate change set
- Proposed environment guard change set
- Rules impact decision
- Emulator integration implementation plan
- Firestore Rules emulator test plan
- Browser E2E implementation plan
- Rollback/reconciliation implementation boundary
- Threat-control traceability
- Implementation Allowlist Candidate
- Documentation
- Manifest
- Local review-only commit

## 6. 변경 허용 범위

이번 Review에서 실제 수정 가능:

- shared/preproduction-hardening-implementation-review/**
- scripts/preprod-implementation-review-*.mjs
- docs/actorlogy/preproduction-hardening-implementation-review/**
- artifacts/preproduction-hardening-implementation-review/**
- Review 전용 신규 test
- package.json의 Review script
- docs/actorlogy/spec-manifest.json
- AGENTS.override.md
- docs/actorlogy/CODEX_HANDOFF.md
- 본 HUMAN-APPROVAL-020

## 7. Read-only 대상

- functions/src/**
- firestore.rules
- storage.rules
- firebase.json
- .firebaserc
- Actor UI
- Staff UI
- Existing tests
- Step 2F frozen implementation
- APPHR 및 기존 frozen stack

## 8. 절대 금지

- Functions Runtime 변경
- App Check Runtime 변경
- Feature Gate Runtime 변경
- firestore.rules 변경
- storage.rules 변경
- firebase.json 변경
- .firebaserc 변경
- Actor/Staff UI 변경
- Production project allowlist 추가
- Production Write
- Production Pilot
- Production Firebase access
- Canonical direct-read 활성화
- Migration
- Backfill
- Deploy
- Push
- PR
- Merge

## 9. 필수 Review 결과

반드시 식별:

- 현재 App Check middleware/config의 exact file/symbol
- 현재 enforcement가 PARTIAL인 정확한 이유
- Production fail-open 가능 경로
- Local emulator bypass 경로
- canonical feature gate exact file/symbol
- gate parse/config failure behavior
- project/environment guard exact boundary
- production project identity source
- Firestore Rules 현재 canonical access 결과
- Rules 변경 필요 여부
- security test exact files
- emulator test exact files
- Browser E2E candidate files
- rollback/reconciliation candidate modules
- observability/logging candidate modules

## 10. 완료조건

1. Exact implementation surface 식별
2. App Check gaps 정확히 식별
3. Fail-closed target 정확히 식별
4. Environment/project guard 위치 식별
5. Rules change necessity 판정
6. Direct-read는 모두 비활성 유지
7. Exact candidate file allowlist
8. Exact prohibited file list
9. Emulator implementation test matrix
10. Rules emulator test matrix
11. Browser E2E implementation matrix
12. Threat-control traceability
13. Rollback/reconciliation ownership boundary
14. Frozen runtime diff 0
15. Rules/Firebase diff 0
16. Manifest PASS

## 11. 권한 상태

PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
MIGRATION AUTHORIZATION = NOT ACTIVE
CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE
PREPRODUCTION HARDENING IMPLEMENTATION AUTHORIZATION = NOT ACTIVE

**승인자:** 강민균
**상태:** APPROVED