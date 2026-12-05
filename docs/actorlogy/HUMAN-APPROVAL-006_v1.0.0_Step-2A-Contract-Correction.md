# HUMAN-APPROVAL-006 v1.0.0

## Actorlogy Step 2A — Canonical Runtime Data Contract Correction Authorization

**승인자:** 강민균
**역할:** TEAM CHIU 대표 / Actorlogy Product Owner
**승인일:** 2026-08-04 KST
**상태:** ACTIVE
**적용단계:** Step 2A Contract Correction
**선행조건:** Step 2A Accepted With Contract Corrections

## 1. Product Owner 결정

Actorlogy Canonical Runtime Data Contract의 공식 식별자를 다음으로 확정한다.

- contractId: ACRDC-001
- contractVersion: ACRDC-0.1-DRAFT

기존 ARDC-001 및 ARDC-0.1-DRAFT 표기는 승인된 공식 식별자로 사용하지 않는다.

## 2. 승인 목적

Step 2A 수락 감사에서 확인된 Contract 누락과 불일치를 수정한다.

이번 승인은 정적 Contract, Schema, Validator, Synthetic Fixture,
Generated Adapter, 문서 및 Manifest 보정에만 적용된다.

실제 Runtime, Firestore, Functions Endpoint 또는 기존 Record를 변경하지 않는다.

## 3. 승인된 작업

- 별도 Local Correction Branch 생성
- ACRDC 식별자 정합화
- Contract-level Authorization Flag 추가
- Idempotency Contract 추가
- Server Verification Contract 확장
- Field Authority Matrix 확장
- Body Region Dictionary Enum 제한
- Body Region Empty·Missing·Duplicate 정책 정의
- Support Request NO·UNSURE 저장 또는 비저장 정책 정의
- Staff-owned Support Processing State 분리
- Valid Synthetic Fixture 최소 8개
- Invalid Synthetic Fixture 최소 25개
- Fixture별 예상 Error Code·Rule 검증
- 누락된 공식 문서와 Section 보완
- Generated Client·Functions Adapter 재생성
- Contract Validator·Drift·Unit Test 수정
- Manifest SHA-256 및 추적성 갱신
- Lint·Unit Test·Frontend Build·Functions Build
- 승인범위 내 Local Commit

## 4. 승인된 파일범위

- shared/runtime-data-contract/**
- src/contracts/**
- functions/src/contracts/**
- src/__tests__의 Runtime Contract 관련 Test
- scripts/runtime-contract-*.mjs
- docs/actorlogy/runtime-contract/**
- artifacts/runtime-contract/**
- package.json의 Contract 관련 Script
- docs/actorlogy/spec-manifest.json
- AGENTS.override.md
- docs/actorlogy/CODEX_HANDOFF.md
- 본 승인문서

## 5. 금지되는 작업

- shared/measurement-registry/** 수정
- 기존 Measurement Adapter 수정
- Actor Daily Check Runtime UI 변경
- Staff Dashboard Runtime 변경
- 신규 Contract의 Runtime Import 또는 활성화
- Firestore Collection 또는 Document Shape 변경
- Firestore Rules 변경
- Storage Rules 변경
- Cloud Functions Endpoint 동작 변경
- 기존 Check-in Write Contract 변경
- 기존 Record Migration 또는 Backfill
- Production implementation_allowlist 등록
- Direct Support Request Runtime 생성
- Production Exposure Runtime 생성
- Intervention, Outcome, Follow-up Runtime 생성
- Composite, Risk, Prediction 개발
- Deploy
- Push
- Pull Request
- Merge
- Production 또는 실제 사용자 데이터 접근

## 6. 필수 보정사항

### Contract 식별자

- contractId = ACRDC-001
- contractVersion = ACRDC-0.1-DRAFT
- Schema, Artifact, Adapter, Test, 문서에서 동일

### Authorization Flags

다음을 Contract Source에 명시하고 모두 false로 유지한다.

- runtimeReadAuthorized
- runtimeWriteAuthorized
- firestoreMigrationAuthorized
- productionDeploymentAuthorized
- compositeAuthorized
- predictionAuthorized

### Idempotency

다음 Scope를 명시한다.

- authenticatedActorId
- verifiedProjectId
- productionDayKey
- questionnaireVersion
- idempotencyKey

Actor와 verified Project는 Server-owned다.

Replacement와 Revision은 NOT_AUTHORIZED 또는 NOT_IMPLEMENTED다.

### Server Verification

다음을 포함한다.

- authenticationVerified
- actorRoleVerified
- approvalStatusVerified
- projectMembershipVerified
- serviceConsentVerified
- serviceConsentVersion
- verificationPerformedAt

모두 Server-only다.

### Field Authority

각 주요 Field에 다음을 포함한다.

- clientWritable
- serverOwned
- actorReadable
- actorCrossUserReadable
- teamChiuProjectScopedReadable
- productionReadable
- researchReadableWithSeparateConsent
- privacyClass

### Body Region

- 승인된 ABR-DICT-0.1 Region Code만 허용
- 임의 문자열 또는 INJURY_ACL 같은 진단성 Code 거부
- 빈 배열과 Missing 구분
- 동일 Region 중복 제출 정책 정의
- Production Read false
- 진단명·질병명·촬영 가능판정 금지

### Support Request

- YES, NO, UNSURE의 저장 의미를 명시
- YES만 별도 요청 Event를 생성하는 Candidate로 정의 가능
- NO와 UNSURE도 유효 Actor Response로 표현 가능
- Staff Processing State는 Server-owned 별도 구조
- Production Read false
- Score·Risk·Prediction과 독립

### Fixtures

최소 Valid 8개, Invalid 25개를 독립 Fixture로 구현한다.

각 Invalid Fixture는 예상 Error Code 또는 Validation Rule을 검증한다.

## 7. 완료조건

1. 공식 식별자 ACRDC로 통일
2. Contract Authorization Flag 6개 모두 false
3. Idempotency Contract 존재
4. Server Verification 완전성
5. Field Authority Matrix 완전성
6. Body Region Enum 폐쇄
7. Empty·Missing·Duplicate 정책 명시
8. Support YES·NO·UNSURE 표현 가능
9. Staff Processing State Server-owned
10. Valid Fixture 8개 이상
11. Invalid Fixture 25개 이상
12. Fixture별 예상 거부사유 검증
13. 공식 문서 Coverage 완전
14. Contract Validate PASS
15. Fixture Test PASS
16. Drift PASS
17. Registry Validate·Drift PASS
18. Unit Test PASS
19. Lint PASS
20. Frontend Build PASS
21. Functions Build PASS
22. Runtime·Rules·Endpoint·Registry 변경 없음
23. Manifest 전체 SHA-256 PASS
24. Deploy·Migration·Push·Production 접근 없음

## 8. 승인 선언

나는 Actorlogy Product Owner로서 위 범위의 Step 2A Contract Correction을 승인한다.

본 승인은 정적 Contract 보정에 한정되며 Runtime 연결과 데이터 Migration을 승인하지 않는다.

**승인자:** 강민균
**상태:** APPROVED