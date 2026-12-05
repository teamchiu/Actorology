# HUMAN-APPROVAL-011 v1.0.0

## Actorlogy Shadow Compatibility Gate Authorization

**승인자:** 강민균
**역할:** TEAM CHIU 대표 / Actorlogy Product Owner
**승인일:** 2026-08-12 KST
**상태:** ACTIVE
**적용단계:** Shadow Compatibility Gate
**선행조건:** Step 2C Accepted and Frozen

## 1. 승인 목적

기존 Actorlogy Daily Check Runtime Contract와 신규 Canonical 체계

AMR-1.0-DRAFT
→ ACRDC-0.1-DRAFT
→ AQD-0.1-DRAFT
→ ARRA-0.1-DRAFT

사이의 의미적·구조적 호환성을 Synthetic Data만으로 비교한다.

이번 단계는 실제 Runtime Migration이 아니다.

기존 Write Path, Firestore Record, Functions Endpoint 또는 실제 사용자
데이터를 변경하거나 읽지 않는다.

## 2. 승인된 작업

- 별도 Local Shadow Compatibility Branch 생성
- Legacy Daily Check Contract Read-only Audit
- Legacy → Canonical Compatibility Matrix 생성
- Synthetic Legacy Fixture 생성
- Synthetic Canonical Fixture 생성
- Dual-path Shadow Comparison Harness 생성
- Field Presence 비교
- Type·Range 비교
- Missingness 비교
- Semantic Compatibility 분류
- Information Loss 분석
- Unsafe Auto-mapping 탐지
- Idempotency Compatibility 분석
- Consent·Identity Boundary 비교
- Support Request Compatibility 분석
- Body Region Compatibility 분석
- Legacy Composite 격리 확인
- Shadow Compatibility Report 생성
- Validator·Unit Test·Drift Test
- Manifest 추적성 갱신
- 승인범위 내 Local Commit

## 3. 승인된 파일범위

- shared/shadow-compatibility/**
- scripts/shadow-compatibility-*.mjs
- src/__tests__의 Shadow Compatibility 관련 신규 Test
- docs/actorlogy/shadow-compatibility/**
- artifacts/shadow-compatibility/**
- package.json의 Shadow 관련 Script
- docs/actorlogy/spec-manifest.json
- AGENTS.override.md
- docs/actorlogy/CODEX_HANDOFF.md
- 본 승인문서

기존 Legacy Runtime Source는 읽기만 허용한다.

## 4. 금지되는 작업

- 기존 Actor Daily Check Runtime 수정
- Staff Dashboard 수정
- AMR 수정
- ACRDC 수정
- AQD 수정
- ARRA 수정
- 기존 Legacy Contract 수정
- Firestore Read
- Firestore Write
- Firestore Rules 수정
- Storage Rules 수정
- Functions Endpoint 수정
- Check-in Write Path 변경
- 실제 Legacy Record Migration
- Backfill
- Canonical Write 활성화
- Production implementation_allowlist 변경
- Actor PIN 재도입
- Composite·Risk·Prediction 신규 개발
- Deploy
- Push
- Pull Request
- Merge
- Production 또는 실제 사용자 데이터 접근

## 5. Compatibility 분류

각 Legacy Field와 Canonical Field 관계는 다음 중 하나로 분류한다.

- EXACT_COMPATIBLE
- STRUCTURALLY_COMPATIBLE
- SEMANTIC_REVIEW_REQUIRED
- INFORMATION_LOSS
- LEGACY_ONLY
- CANONICAL_ONLY
- BLOCKED_UNSAFE_MAPPING
- NOT_APPLICABLE

자동 Migration 가능 여부와 Compatibility는 별개다.

Compatibility가 높아도 automaticMigrationAuthorized=false이면
자동 Migration을 승인하지 않는다.

## 6. Legacy 보호원칙

다음 Legacy 관계는 기존 Master Registry 정책을 유지한다.

- fatigue → fatigue_current = MIGRATE_WITH_REVIEW
- mentalTension → shooting_related_burden = DO_NOT_MIGRATE
- sceneDemand → perceived_production_load = DO_NOT_MIGRATE
- perceivedRecovery → global_condition_anchor = DO_NOT_MIGRATE
- energyLevel → global_condition_anchor = DO_NOT_MIGRATE
- focusArea → body_region_events = KEEP_AND_WRAP
- metrics.readiness → none = DEPRECATE_LATER
- metrics.sceneRisk → none = DEPRECATE_LATER
- metrics.actionLevel → none = DEPRECATE_LATER

Shadow Gate는 위 정책을 완화할 수 없다.

## 7. 완료조건

1. Legacy Contract 구조 식별
2. Canonical Contract 구조 식별
3. Field-by-field Compatibility Matrix
4. Question-by-question Compatibility Matrix
5. Missingness 차이 분석
6. Type·Range 차이 분석
7. Semantic mismatch 분석
8. Information loss 분석
9. Unsafe auto-mapping 탐지
10. Legacy Composite 격리
11. Support Request 차이 분석
12. Body Region 차이 분석
13. Identity·Consent 차이 분석
14. Idempotency 차이 분석
15. Synthetic Dual-path Fixture PASS
16. Legacy actual user data 사용 0
17. Production Firebase access 0
18. AMR·ACRDC·AQD·ARRA Hash 유지
19. Runtime UI·Rules·Endpoint 변경 없음
20. Unit Test PASS
21. Lint PASS
22. Frontend Build PASS
23. Functions Build PASS
24. Manifest SHA-256 전체 PASS
25. Migration·Deploy·Push 없음

## 8. 승인 선언

나는 Actorlogy Product Owner로서 위 범위의 Shadow Compatibility Gate를 승인한다.

본 승인은 비교·감사·Synthetic Test에 한정되며 Write Migration 또는
Production Runtime 전환을 승인하지 않는다.

**승인자:** 강민균
**상태:** APPROVED