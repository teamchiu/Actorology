# HUMAN-APPROVAL-003 v1.0.0

## Actorlogy Step 1 — Canonical Master Registry Authorization

**승인자:** 강민균
**역할:** TEAM CHIU 대표 / Actorlogy Product Owner
**승인일:** 2026-08-04 KST
**상태:** ACTIVE
**적용단계:** Step 1 — Canonical Master Registry
**선행조건:** Step 0.5 PASS

## 승인 목적

Actorlogy의 Construct, Question, Field, Version, Missing Code, 접근권한,
Legacy Alias, Validation Status를 하나의 Canonical Master Registry로
통합하는 작업을 승인한다.

이번 단계는 Registry와 정적 Data Contract 기준을 만드는 단계다.
실제 Daily Check Runtime, Firestore Document 또는 Production Workflow를
신규 Contract로 전환하지 않는다.

## 승인된 작업

- Step 1 Local Branch 생성
- Canonical Master Registry Source 생성
- Construct Registry 생성
- Question 및 Field Registry 생성
- Version Registry 생성
- Missing Code Registry 생성
- Access Matrix 생성
- Legacy Alias Matrix 생성
- Traceability Matrix 생성
- Registry Validator와 Unit Test 생성
- Registry Documentation 생성
- Runtime-neutral Shared Type 및 Adapter 생성
- Registry 관련 Lint, Unit Test, Frontend Build, Functions Build
- 검토된 Local Commit

## 승인된 파일범위

- Registry용 Shared 또는 Root-level Source
- src/measurement/**
- src/types/**
- functions/src/**의 Registry Adapter 또는 Type-only 연결
- scripts/**의 Registry Validator와 Export Script
- docs/actorlogy/measurement/**
- 관련 Unit Test
- package.json의 Registry Script
- 필요한 최소 TypeScript Configuration

## 금지되는 작업

- Actor Daily Check Runtime UI 변경
- Staff Dashboard Runtime 변경
- Firestore Collection 또는 Document Shape 변경
- Firestore Rules 변경
- Storage Rules 변경
- Cloud Functions Endpoint 동작 변경
- 기존 Check-in Write Contract 변경
- Direct Support Request 구현
- Production Exposure 구현
- Intervention, Outcome, Follow-up 구현
- 새로운 Trend Engine 구현
- 기존 데이터 Migration 또는 Backfill
- Legacy Composite에서 Canonical Field 역산
- Readiness, Risk, Composite, Prediction 개발
- Firebase 또는 Production Deploy
- Push, Pull Request, Merge
- Production 또는 실제 사용자 데이터 접근
- Actor PIN 재도입
- Backend 변경

## Registry 안전원칙

모든 Question은 다음 조건을 충족해야 한다.

- scoreInput = false
- requiredForScore = false
- productionVisible = false
- actorVisible 명시
- teamChiuVisible 명시
- validationStatus 명시
- questionnaireVersion 명시
- recallPeriod 명시
- higherMeans 명시
- missingCodes 명시
- privacyClass 명시

이번 단계에서 APPROVED_CORE Question을 생성하지 않는다.

## Legacy 보호원칙

다음 Legacy Field는 자동변환하지 않는다.

- mentalTension
- sceneDemand
- perceivedRecovery
- energyLevel
- Legacy Readiness
- Legacy Scene Risk
- Legacy Risk Color
- Legacy Composite

Legacy 관계는 Alias Matrix로만 기록한다.
기존 Record를 수정, 삭제 또는 Backfill하지 않는다.

## 완료조건

1. 단일 Canonical Registry Source
2. Construct ID 중복 없음
3. Question ID 중복 없음
4. Field Name 중복 없음
5. 모든 Question의 Construct와 Version 연결
6. 모든 scoreInput이 false
7. 모든 requiredForScore가 false
8. 모든 productionVisible이 false
9. APPROVED_CORE Question 없음
10. Missing Code 중복 없음
11. Unsafe Legacy 자동변환 없음
12. Access Matrix와 Traceability Matrix 존재
13. Registry Validator PASS
14. Unit Test PASS
15. Frontend Build PASS
16. Functions Build PASS
17. Runtime UI, Endpoint, Firestore 변경 없음
18. Deploy, Migration, Production 접근 없음

## 승인 선언

나는 Actorlogy Product Owner로서 위 범위의 Step 1 Canonical Master
Registry 구현을 승인한다.

본 승인은 Registry와 정적 Data Contract에 한정되며 Runtime Questionnaire
전환 또는 Firebase Data Migration을 승인하지 않는다.

**승인자:** 강민균
**상태:** APPROVED