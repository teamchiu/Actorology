# HUMAN-APPROVAL-012 v1.0.0

## Actorlogy Step 2D — Write Migration Architecture Design Only Authorization

**승인자:** 강민균
**역할:** TEAM CHIU 대표 / Actorlogy Product Owner
**승인일:** 2026-08-12 KST
**상태:** ACTIVE
**적용단계:** Step 2D — Write Migration Design Only
**선행조건:** Shadow Compatibility Gate Accepted and Frozen

## 1. 승인 목적

기존 Actorlogy Daily Check Write Path에서 Canonical Architecture로
전환하기 위한 Migration Architecture를 정적으로 설계한다.

Frozen canonical stack:

AMR-1.0-DRAFT
ACRDC-0.1-DRAFT
AQD-0.1-DRAFT
ARRA-0.1-DRAFT

Shadow Compatibility Gate 결과를 근거로 다음을 설계한다.

- Explicit Mapping
- Dual-write Architecture
- Idempotency
- Identity and Consent Verification
- Failure Handling
- Rollback
- Observability
- Cutover Criteria
- Legacy Retirement Preconditions

이번 승인은 설계만 승인한다.

실제 Runtime Write, Firestore Migration, Backfill, Dual-write 실행,
Production Deployment는 승인하지 않는다.

## 2. 현재 Migration Blocker

다음은 설계에서 반드시 유지해야 하는 Blocker다.

- semantic 비동등 Legacy mapping
- ambiguous Legacy missingness
- ABR-DICT-0.1 approved Region Code 부재
- Legacy client-owned identity/consent와 Canonical server-owned authority 차이
- Legacy idempotency와 Canonical 5요소 idempotency 불일치

위 조건을 임의 추정으로 해소하지 않는다.

## 3. 고정 Legacy Mapping 정책

다음 정책은 완화할 수 없다.

fatigue -> fatigue_current
MIGRATE_WITH_REVIEW

mentalTension -> shooting_related_burden
DO_NOT_MIGRATE

sceneDemand -> perceived_production_load
DO_NOT_MIGRATE

perceivedRecovery -> global_condition_anchor
DO_NOT_MIGRATE

energyLevel -> global_condition_anchor
DO_NOT_MIGRATE

focusArea -> body_region_events
KEEP_AND_WRAP
단, ABR Code 발행 전 Canonical ANSWERED mapping 금지

metrics.readiness -> none
DEPRECATE_LATER

metrics.sceneRisk -> none
DEPRECATE_LATER

metrics.actionLevel -> none
DEPRECATE_LATER

Legacy composite와 status를 Canonical 값으로 역산하지 않는다.

## 4. 승인된 작업

- 별도 Local Design Branch 생성
- Authoritative Write Migration Design Source 생성
- Migration Phase Model 설계
- Explicit Mapping Plan 설계
- Dual-write Design 설계
- Server Authority Gate 설계
- Canonical Idempotency 적용 설계
- Failure Matrix 설계
- Rollback Design
- Cutover Criteria
- Legacy Retirement Criteria
- Observability Contract
- Privacy-safe Audit Event Design
- Synthetic Migration Scenario 생성
- Design Validator
- Deterministic Artifact
- Documentation
- Manifest 추적성
- Unit Test
- Lint 및 Build
- 승인범위 내 Local Commit

## 5. 승인된 파일범위

- shared/write-migration-design/**
- scripts/write-migration-design-*.mjs
- src/__tests__의 Step 2D Design 전용 신규 Test
- docs/actorlogy/write-migration-design/**
- artifacts/write-migration-design/**
- package.json의 Design 전용 Script
- docs/actorlogy/spec-manifest.json
- AGENTS.override.md
- docs/actorlogy/CODEX_HANDOFF.md
- 본 승인문서

## 6. 금지되는 작업

- 기존 Actor Runtime UI 수정
- Staff Runtime UI 수정
- AMR 수정
- ACRDC 수정
- AQD 수정
- ARRA 수정
- Shadow Compatibility Source 수정
- Existing Check-in Runtime 수정
- Existing Write Handler 수정
- Functions Endpoint 동작 수정
- Firestore Collection 또는 Document Shape 수정
- Firestore Rules 수정
- Storage Rules 수정
- Firebase Configuration 수정
- Dual-write 구현
- Canonical Write 활성화
- Legacy Write 비활성화
- 실제 Migration 실행
- Historical Backfill
- 실제 Rollback 실행
- Production Data Read
- Production Data Write
- implementation_allowlist 추가
- Deploy
- Push
- Pull Request
- Merge

## 7. Design Authorization Flags

다음 Flag는 Authoritative Design Source에 존재해야 하며 모두 false다.

- runtimeDualReadAuthorized
- runtimeDualWriteAuthorized
- canonicalWriteAuthorized
- legacyWriteDisableAuthorized
- backfillAuthorized
- migrationExecutionAuthorized
- rollbackExecutionAuthorized
- productionDeploymentAuthorized
- productionDataAccessAuthorized

## 8. 완료조건

1. 단일 Authoritative Migration Design Source
2. Frozen Stack Version Pin
3. Shadow Compatibility 결과 연결
4. Field Mapping Disposition 완전성
5. Unsafe Mapping 자동변환 0
6. Legacy Composite Mapping 0
7. Missing Code 추론 0
8. Body Region Mapping Block 유지
9. Server Identity Verification Design
10. Server Membership Verification Design
11. Server Consent Verification Design
12. Canonical 5요소 Idempotency Design
13. Dual-write Failure Matrix
14. Atomicity 또는 Compensating Strategy 명시
15. Retry 정책
16. Duplicate 정책
17. Rollback Trigger
18. Rollback Scope
19. Cutover Entry Criteria
20. Cutover Exit Criteria
21. Legacy Retirement Criteria
22. Privacy-safe Observability
23. Synthetic Migration Scenario PASS
24. Invalid Design Scenario 거부
25. AMR·ACRDC·AQD·ARRA·Shadow Hash 유지
26. Runtime·Rules·Endpoint Diff 0
27. Unit Test PASS
28. Lint PASS
29. Frontend Build PASS
30. Functions Build PASS
31. Manifest SHA-256 전체 PASS
32. Migration·Deploy·Push·Production 접근 없음

## 9. 승인 선언

나는 Actorlogy Product Owner로서 위 범위의 Step 2D Write Migration
Architecture Design Only 작업을 승인한다.

이 승인은 Write Path 구현이나 Migration 실행 승인이 아니다.

**승인자:** 강민균
**상태:** APPROVED