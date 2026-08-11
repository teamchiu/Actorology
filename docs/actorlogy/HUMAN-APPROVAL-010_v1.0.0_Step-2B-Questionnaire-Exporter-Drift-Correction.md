# HUMAN-APPROVAL-010 v1.0.0

## Actorlogy Step 2B — Questionnaire Exporter Drift Correction Authorization

**승인자:** 강민균
**역할:** TEAM CHIU 대표 / Actorlogy Product Owner
**승인일:** 2026-08-12 KST
**상태:** ACTIVE
**적용단계:** Step 2B Documentation Generator Correction
**선행조건:** Step 2C Conditional Pass

## 1. 승인 목적

Step 2C 검증 중 발견된 Step 2B Questionnaire 문서 생성기와 공식 문서 간
기존 Drift를 제거한다.

확인된 Drift 대상:

- docs/actorlogy/questionnaire/QUESTIONNAIRE_OVERVIEW.md
- docs/actorlogy/questionnaire/STEP-2B-LIMITATIONS.md
- scripts/questionnaire-export.mjs

이번 승인은 문서 생성기와 생성 문서의 정합성 보정에만 적용된다.

## 2. Source of Truth 원칙

다음 Frozen Source는 변경하지 않는다.

- AMR-1.0-DRAFT
- ACRDC-0.1-DRAFT
- AQD-0.1-DRAFT
- ARRA-0.1-DRAFT

Questionnaire Exporter는 Frozen AQD와 Product Owner가 승인한 다음 공식
Question Count를 반영해야 한다.

- ASDC-Q-0.1 = 10
- APEX-Q-0.1 = 1
- Total Canonical Questions = 11

문서 생성기가 공식 승인문서를 과거 표현으로 되돌려서는 안 된다.

## 3. 승인된 작업

- 별도 Local Documentation Correction Branch 생성
- scripts/questionnaire-export.mjs 조사 및 보정
- 필요한 경우 Questionnaire 문서 생성 Helper의 최소 보정
- QUESTIONNAIRE_OVERVIEW.md 재생성 또는 정합화
- STEP-2B-LIMITATIONS.md 재생성 또는 정합화
- Questionnaire Export 결정론 검증
- Questionnaire Drift 검사
- 기존 Questionnaire Validator 실행
- AQD·ACRDC·AMR·ARRA Drift 검사
- Manifest SHA-256 갱신
- HUMAN-APPROVAL-010 Manifest 등록
- 관련 Unit Test 또는 Exporter Test가 이미 존재하면 필요한 최소 보정
- 승인범위 내 Local Commit

## 4. 승인된 파일범위

- scripts/questionnaire-export.mjs
- scripts/questionnaire-*.mjs 중 Exporter가 직접 사용하는 Generator Helper
- docs/actorlogy/questionnaire/QUESTIONNAIRE_OVERVIEW.md
- docs/actorlogy/questionnaire/STEP-2B-LIMITATIONS.md
- Questionnaire Exporter 관련 기존 Test 1개 또는 신규 Test 1개
- docs/actorlogy/spec-manifest.json
- AGENTS.override.md
- docs/actorlogy/CODEX_HANDOFF.md
- 본 승인문서

## 5. 금지되는 작업

- shared/measurement-registry/** 수정
- shared/runtime-data-contract/** 수정
- shared/questionnaire-definition/** 수정
- shared/runtime-read-adapter/** 수정
- src/measurement/** 수정
- src/contracts/** 수정
- src/questionnaires/generated/** 수정
- src/questionnaires/runtime-read/** 수정
- functions의 기존 Generated Source 수정
- Runtime UI 수정
- Staff Dashboard 수정
- Firestore 또는 Storage Rules 수정
- Functions Endpoint 수정
- Existing Check-in Contract 수정
- package.json 수정
- Migration 또는 Backfill
- Deploy
- Push
- Pull Request
- Merge
- Production 또는 실제 사용자 데이터 접근

## 6. 완료조건

1. Questionnaire Exporter가 공식 Question Count를 생성
2. ASDC-Q-0.1 = 10
3. APEX-Q-0.1 = 1
4. Total Canonical Questions = 11
5. QUESTIONNAIRE_OVERVIEW.md Drift 없음
6. STEP-2B-LIMITATIONS.md Drift 없음
7. questionnaire:export PASS
8. questionnaire:validate PASS
9. questionnaire:check-drift PASS
10. questionnaire:test-fixtures PASS
11. read-adapter:validate PASS
12. read-adapter:check-drift PASS
13. AMR Drift PASS
14. ACRDC Drift PASS
15. AQD Frozen Hash 유지
16. ARRA Frozen Hash 유지
17. Manifest 전체 SHA-256 PASS
18. Runtime·Rules·Endpoint 변경 없음
19. Deploy·Migration·Push·Production 접근 없음

## 7. 승인 선언

나는 Actorlogy Product Owner로서 위 범위의 Step 2B Questionnaire Exporter
Drift Correction만 승인한다.

본 승인은 AQD 또는 Runtime Adapter의 의미 변경을 승인하지 않는다.

**승인자:** 강민균
**상태:** APPROVED