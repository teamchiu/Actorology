# HUMAN-APPROVAL-009 v1.0.0

## Actorlogy Step 2C — Read-only Questionnaire Runtime Adapter Authorization

**승인자:** 강민균
**역할:** TEAM CHIU 대표 / Actorlogy Product Owner
**승인일:** 2026-08-12 KST
**상태:** ACTIVE
**적용단계:** Step 2C — Read-only Runtime Adapter
**선행조건:** Step 2B Accepted and Frozen

## 1. 승인 목적

AMR-1.0-DRAFT, ACRDC-0.1-DRAFT, AQD-0.1-DRAFT를 기반으로
Questionnaire Definition을 Runtime이 안전하게 읽을 수 있는
UI-neutral ViewModel로 변환하는 Read-only Adapter를 설계한다.

이번 단계는 AQD를 읽고 정렬, Localization, Missing Option,
Accessibility, Blocked State와 Validation Metadata를 계산하는
순수 변환 계층을 만드는 단계다.

실제 Actor Daily Check UI에 연결하지 않는다.
실제 Submit 또는 Write Path를 변경하지 않는다.

## 2. 승인된 작업

- Step 2C Local Branch 생성
- 단일 Read-only Runtime Adapter Contract 생성
- AQD → Questionnaire ViewModel 변환
- Morning Questionnaire ViewModel 생성
- Exposure Questionnaire Draft ViewModel 생성
- Locale Resolution
- Section·Question Ordering
- Control Presentation Mapping
- Missing Option Filtering
- Accessibility Metadata Mapping
- Body Region BLOCKED State Mapping
- Support Request Presentation Mapping
- Local Completion State Calculation
- Deterministic Adapter Output
- Synthetic Read Scenario 생성
- Adapter Validator 및 Drift Test
- Snapshot 또는 Structural Test
- 기존 UI와의 비침투적 Compatibility Audit
- 문서 생성
- Manifest 추적성 갱신
- Unit Test·Lint·Frontend Build·Functions Build
- 승인범위 내 Local Commit

## 3. 승인된 파일범위

- shared/runtime-read-adapter/**
- src/questionnaires/runtime-read/**
- src/__tests__의 Step 2C 관련 신규 Test
- scripts/runtime-read-adapter-*.mjs
- docs/actorlogy/runtime-read-adapter/**
- artifacts/runtime-read-adapter/**
- package.json의 Step 2C 관련 Script
- docs/actorlogy/spec-manifest.json
- AGENTS.override.md
- docs/actorlogy/CODEX_HANDOFF.md
- 본 승인문서

Functions에 공유 Type이 필요할 경우 type-only Generated Adapter만 허용한다.

## 4. 금지되는 작업

- shared/measurement-registry/** 수정
- shared/runtime-data-contract/** 수정
- shared/questionnaire-definition/** 수정
- 기존 AMR·ACRDC·AQD Generated Adapter 수정
- Actor Daily Check Runtime Component 수정
- Staff Dashboard Runtime 수정
- 기존 Runtime Component에 신규 Adapter Import
- 신규 Adapter를 Production Runtime에 활성화
- 실제 Form Rendering 구현
- Submit Handler 변경
- Firestore Read Path 변경
- Firestore Write Path 변경
- Firestore Rules 변경
- Storage Rules 변경
- Functions Endpoint 동작 변경
- 기존 Check-in Contract 변경
- Migration 또는 Backfill
- Body Region Code 발명
- Body Region ANSWERED Input 활성화
- Readiness, Risk, Composite, Prediction 개발
- Production 개인 접근권한 변경
- Deploy
- Push
- Pull Request
- Merge
- Production 또는 실제 사용자 데이터 접근

## 5. Read-only Adapter 안전원칙

- Adapter는 Pure 또는 Deterministic Transformation이어야 한다.
- Firebase SDK를 Import하지 않는다.
- React를 Import하지 않는다.
- Browser Storage를 읽지 않는다.
- 실제 사용자 데이터를 읽지 않는다.
- Network Request를 수행하지 않는다.
- AQD Source를 수정하지 않는다.
- AMR 또는 ACRDC 의미를 재해석하지 않는다.
- productionVisible=false를 변경하지 않는다.
- scoreInput=false를 변경하지 않는다.
- predictionFeature=false를 변경하지 않는다.
- Body Region은 BLOCKED_PENDING_DICTIONARY를 유지한다.
- Support Request는 Threshold와 독립적으로 유지한다.
- Locale Fallback으로 다른 언어의 Copy를 자동 노출하지 않는다.
- Missing System Code는 Actor Option에 노출하지 않는다.
- Runtime Write 또는 Submit 기능을 제공하지 않는다.

## 6. 완료조건

1. 단일 Authoritative Adapter Contract
2. AMR·ACRDC·AQD Version Pin
3. Pure deterministic transformation
4. AQD Morning 10 Question 정확한 ViewModel
5. APEX Draft 1 Question 정확한 ViewModel
6. 총 Canonical Question 11개 추적
7. Section Order 정확성
8. Question Order 정확성
9. Focus Order 정확성
10. ko·en Locale 완전성
11. Missing Actor-selectable Filtering
12. System Missing 숨김
13. Body Region Blocked 유지
14. Support Request 독립성 유지
15. Production Visibility false 유지
16. Score·Risk·Prediction Hook 없음
17. Accessibility Metadata 보존
18. Completion State 로컬 계산
19. Unknown Locale 거부
20. Invalid AQD State 거부
21. Deterministic Output
22. Synthetic Read Scenario PASS
23. Adapter Drift PASS
24. AQD Drift PASS
25. ACRDC Drift PASS
26. AMR Drift PASS
27. Unit Test PASS
28. Lint PASS
29. Frontend Build PASS
30. Functions Build PASS
31. 기존 Runtime Import 0
32. Runtime UI·Rules·Endpoint 변경 없음
33. Manifest SHA-256 전체 PASS
34. Deploy·Migration·Push·Production 접근 없음

## 7. 승인 선언

나는 Actorlogy Product Owner로서 위 범위의 Step 2C Read-only Runtime
Adapter 구현을 승인한다.

본 승인은 AQD를 ViewModel로 변환하는 정적·읽기 전용 Adapter에 한정되며
실제 Runtime UI 연결, Firebase Read·Write 또는 Submission Workflow를
승인하지 않는다.

**승인자:** 강민균
**상태:** APPROVED