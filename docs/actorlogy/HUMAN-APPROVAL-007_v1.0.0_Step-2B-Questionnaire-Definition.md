# HUMAN-APPROVAL-007 v1.0.0

## Actorlogy Step 2B — Questionnaire Definition and Presentation Contract Authorization

**승인자:** 강민균
**역할:** TEAM CHIU 대표 / Actorlogy Product Owner
**승인일:** 2026-08-04 KST
**상태:** ACTIVE
**적용단계:** Step 2B — Questionnaire Definition and Presentation Contract
**선행조건:** Step 2A Accepted and Frozen

## 1. 승인 목적

AMR-1.0-DRAFT Master Registry와 ACRDC-0.1-DRAFT Runtime Data Contract를
기반으로 Actorlogy Questionnaire의 UI-neutral Definition과 Presentation
Contract를 설계한다.

이번 단계는 질문 순서, Section, 표시문구, 입력 Control, 접근성 Metadata,
Required·Optional 상태, 조건부 표시, Missing 선택, Validation Message,
한국어·영어 Copy와 Synthetic Scenario를 정의한다.

실제 React UI, Firebase Write Path 또는 Functions Endpoint는 변경하지 않는다.

## 2. 승인된 작업

- Step 2B Local Branch 생성
- 단일 Authoritative Questionnaire Definition Source 생성
- ASDC-Q-0.1 Morning Questionnaire Definition 생성
- APEX-Q-0.1 Exposure Questionnaire Draft Definition 생성
- Question Order와 Section Definition 생성
- 한국어·영어 Wording과 Helper Copy 연결
- UI-neutral Input Control Contract 생성
- Required·Optional·Blocked 상태 정의
- Missing Response Presentation 정의
- Declarative Visibility와 Skip Logic 정의
- Accessibility Metadata 정의
- Validation Message Dictionary 정의
- Questionnaire Progress와 Completion Contract 정의
- Synthetic Questionnaire Scenario 생성
- Client·Functions Type-only Generated Adapter 생성
- Questionnaire Validator·Drift Test 생성
- Documentation 생성
- Manifest SHA-256와 추적성 갱신
- Lint·Unit Test·Frontend Build·Functions Build
- 승인범위 내 Local Commit

## 3. 승인된 파일범위

- shared/questionnaire-definition/**
- src/questionnaires/**
- functions/src/questionnaires/**
- src/__tests__의 Questionnaire 관련 신규 Test
- scripts/questionnaire-*.mjs
- docs/actorlogy/questionnaire/**
- artifacts/questionnaire/**
- package.json의 Questionnaire 관련 Script
- docs/actorlogy/spec-manifest.json
- AGENTS.override.md
- docs/actorlogy/CODEX_HANDOFF.md
- 본 승인문서

## 4. 금지되는 작업

- Actor Daily Check React Component 변경
- Staff Dashboard 변경
- 기존 Runtime Component에서 신규 Questionnaire Import
- 실제 Form Rendering 구현
- 실제 Submit Button 동작 변경
- ACRDC Contract Source 수정
- AMR Master Registry Source 수정
- Firestore Collection 또는 Document Shape 변경
- Firestore Rules 변경
- Storage Rules 변경
- Functions Endpoint 동작 변경
- 기존 Check-in Write Contract 변경
- Runtime Read Adapter 연결
- Runtime Write Adapter 연결
- Migration 또는 Backfill
- Body Region Code 발명
- Body Region ANSWERED 입력 활성화
- Readiness, Risk, Composite, Prediction 개발
- Production 개인 접근권한 부여
- Deploy, Push, Pull Request, Merge
- Production 또는 실제 사용자 데이터 접근

## 5. Questionnaire 안전원칙

- 모든 Question ID와 Field Name은 AMR-1.0-DRAFT와 일치해야 한다.
- 모든 Payload 의미는 ACRDC-0.1-DRAFT와 일치해야 한다.
- UI Copy는 의료진단·치료·촬영 가능판정을 의미하지 않는다.
- Support Request는 점수와 독립된 Actor 선택이다.
- Missing은 정상 또는 0으로 표시하지 않는다.
- Question 표시순서가 점수나 위험등급을 의미하지 않는다.
- Production 개인열람을 암시하는 Copy를 사용하지 않는다.
- 한국어와 영어는 별도 완성 Copy로 관리한다.
- 번역 Key 누락 시 자동 Fallback으로 잘못된 언어를 표시하지 않는다.
- ABR Region Code가 없으므로 Body Region ANSWERED Control은 BLOCKED 상태다.
- Body Region Missing 선택과 향후 입력 위치만 Draft로 정의한다.
- 신규 Skip Logic은 Registry에 근거가 없으면 NOT_AUTHORIZED로 표시한다.
- 실제 Runtime Import는 Step 2C 이전까지 금지한다.
- 실제 Write Path 적용은 Step 2D 이전까지 금지한다.

## 6. 완료조건

1. 단일 Authoritative Questionnaire Definition
2. AMR와 ACRDC Version 연결
3. Canonical Question 총 11개 추적
4. ASDC-Q-0.1 Morning Questionnaire 10개 및 APEX-Q-0.1 Exposure Questionnaire Draft 1개 추적
5. Question ID·Field Pair 일치
6. Question 중복 없음
7. Section과 Order 중복 없음
8. 한국어·영어 Copy 완전성
9. Input Control Type 명시
10. Required·Optional 상태 명시
11. Missing Presentation 명시
12. Unsupported Skip Logic 없음
13. Support Request 독립성
14. Body Region BLOCKED 상태
15. Production Visibility false
16. Score·Risk·Prediction Hook 없음
17. Accessibility Metadata 완전성
18. Validation Message Dictionary 완전성
19. Synthetic Valid Scenario PASS
20. Synthetic Invalid Scenario 전부 거부
21. Generated Adapter Drift PASS
22. AMR Registry Drift PASS
23. ACRDC Contract Drift PASS
24. Unit Test PASS
25. Lint PASS
26. Frontend Build PASS
27. Functions Build PASS
28. Runtime UI·Endpoint·Rules 변경 없음
29. Manifest 전체 SHA-256 PASS
30. Deploy·Migration·Push·Production 접근 없음

## 7. 승인 선언

나는 Actorlogy Product Owner로서 위 범위의 Step 2B Questionnaire Definition
및 Presentation Contract 구현을 승인한다.

본 승인은 UI-neutral Definition에 한정되며 실제 화면 연결, Runtime Read,
Runtime Write 또는 Firebase Data Migration을 승인하지 않는다.

**승인자:** 강민균
**상태:** APPROVED
