# HUMAN-APPROVAL-008 v1.0.0

## Actorlogy Step 2B — Questionnaire Count Clarification Authorization

**승인자:** 강민균
**역할:** TEAM CHIU 대표 / Actorlogy Product Owner
**승인일:** 2026-08-12 KST
**상태:** ACTIVE
**적용단계:** Step 2B Documentation Governance Correction
**선행조건:** Step 2B Conditional Pass

## 1. Product Owner Clarification

Step 2B의 Canonical Questionnaire 추적 기준을 다음과 같이 확정한다.

총 Canonical Question 수는 11개다.

- ASDC-Q-0.1 Morning Questionnaire: 10개
- APEX-Q-0.1 Exposure Questionnaire Draft: 1개

따라서 기존 HUMAN-APPROVAL-007의
"ASDC-Q-0.1 질문 11개 추적"이라는 표현은 문서상 계수 오류다.

정확한 완료조건은 다음과 같다.

- ASDC-Q-0.1의 실제 AMR Question 10개 전부 추적
- APEX-Q-0.1의 실제 AMR Question 1개 전부 추적
- 총 11개 Canonical Question 추적

새 Question을 생성하지 않는다.
APEX Question을 ASDC로 재분류하지 않는다.
AMR Master Registry를 수정하지 않는다.
ACRDC Runtime Contract를 수정하지 않는다.
AQD Questionnaire Definition Source를 수정하지 않는다.

## 2. 승인된 작업

- HUMAN-APPROVAL-007의 Question Count 표현 정정
- 관련 Step 2B 공식 문서의 동일 표현 정정
- HUMAN-APPROVAL-008 Manifest 등록
- AGENTS.override.md 및 CODEX_HANDOFF.md Manifest SHA-256 갱신
- 수정 문서 SHA-256 갱신
- Manifest 존재성·중복·Hash 감사
- 승인범위 내 Local Documentation Commit

## 3. 금지되는 작업

- shared/measurement-registry/** 수정
- shared/runtime-data-contract/** 수정
- shared/questionnaire-definition/** 수정
- Generated Adapter 수정
- Questionnaire Fixture 수정
- Validator 또는 Test 수정
- package.json 수정
- Actor Runtime UI 수정
- Staff Dashboard 수정
- Firestore·Storage Rules 수정
- Functions Endpoint 수정
- Migration 또는 Backfill
- Deploy
- Push
- PR
- Merge
- Production 또는 실제 사용자 데이터 접근

## 4. 완료조건

1. HUMAN-APPROVAL-007에서 ASDC 10 + APEX 1 구조가 명확함
2. 총 Canonical Question 11개임을 명시
3. 새 Question 생성 없음
4. AMR·ACRDC·AQD 변경 없음
5. HUMAN-APPROVAL-008 Manifest 등록
6. Manifest JSON PASS
7. Document ID·Path 중복 없음
8. 등록 파일 존재성 PASS
9. SHA-256 전체 PASS
10. Runtime 변경 없음

## 5. 승인 선언

나는 Actorlogy Product Owner로서 위 문서 정정만 승인한다.

**승인자:** 강민균
**상태:** APPROVED