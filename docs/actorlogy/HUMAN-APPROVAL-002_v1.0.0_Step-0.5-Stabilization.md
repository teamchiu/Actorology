# HUMAN-APPROVAL-002 v1.0.0

## Actorlogy Step 0.5 Stabilization Authorization

**승인자:** 강민균
**역할:** TEAM CHIU 대표 / Actorlogy Product Owner
**승인일시:** 2026-07-30 21:03 KST
**승인상태:** ACTIVE
**적용단계:** Step 0.5 — Pre-Registry Stabilization
**승인 종료조건:** Step 0.5 PASS 판정 또는 본 승인 철회

---

## 1. 승인 목적

Actorlogy Master Registry 및 Canonical Questionnaire 구현 전에 현재 Repository의 보안·거버넌스·테스트 기준선을 안정화하는 작업을 승인한다.

본 승인은 새로운 측정기능이나 점수체계를 개발하기 위한 승인이 아니다.

다음 문제의 수정만을 승인한다.

1. 계정 간 Local Cache 격리
2. 로그아웃 및 계정전환 시 Actor 임시데이터 정리
3. 서버 Daily Check의 Service Consent 검증
4. 민감정보 Console Logging 제거 또는 마스킹
5. Avatar Cross-user Access 제한
6. 미승인 Composite·Risk·Color·Ranking·촬영 적합성 표현의 운영노출 격리
7. 기존 Unit Test 실패 수정
8. Framer Motion Runtime Error 수정
9. Synthetic-only Unit·Rules·Functions·Integration Test
10. Step 0.5 변경사항의 Branch 및 Commit 보존

---

## 2. 승인된 Git 작업

다음 작업을 승인한다.

* 현재 Repository 상태 확인
* `fix/pre-registry-stabilization` Branch 생성
* 비밀정보·실데이터·생성파일을 제외한 현재 변경사항의 안전한 Snapshot Commit
* Step 0.5 작업별 분리 Commit
* `git diff`, `git status`, `git log` 사용
* Test를 위한 Local Emulator 사용

다음 작업은 승인하지 않는다.

* `git reset --hard`
* `git clean -fd`
* Force Push
* 기존 사용자 변경의 임의 폐기
* 실제 Remote Push
* Main Branch 직접 수정
* 검토하지 않은 `git add .`

---

## 3. 승인된 Application 변경

Step 0.5 목적을 위해 필요한 범위에서 다음 영역의 수정을 승인한다.

### Client Security and Session

* `src/utils/storage.ts`
* `src/routes/me/flow.tsx`
* `src/stores/useAuthStore.ts`
* `src/stores/useOfflineQueueStore.ts`
* 관련 Session·Cache Utility
* 관련 Unit Test

### Service Consent

* `functions/src/routes/me.ts`
* `functions/src/middleware.ts`
* `functions/src/types.ts`
* `src/routes/me/consent.tsx`
* 관련 API Client 및 Error Handling
* 관련 Unit·Integration Test

### Avatar and Privacy

* `storage.rules`
* Avatar 표시 관련 Client Component
* 민감정보 Logging 관련 Source
* 관련 Rules Test

### Legacy Decision Metric Quarantine

* Staff Dashboard
* Actor Trend
* Actor Detail
* Report
* Export Preview
* 중앙 Governance Feature Flag
* 관련 Unit·Component Test

필요한 경우 위 작업과 직접 연결된 최소한의 인접 파일 수정도 허용한다.

최종 보고서에는 수정한 모든 파일과 수정 이유를 명시해야 한다.

---

## 4. 승인된 Firebase 작업

다음 Local 작업을 승인한다.

* Firestore Rules 수정
* Storage Rules 수정
* Firebase Emulator Suite 실행
* Synthetic Test Account 사용
* Synthetic Emulator Data 생성
* Rules Behavioral Test
* Local Functions Integration Test

다음 작업은 승인하지 않는다.

* Firebase Deploy
* Production Firestore 접근
* Production Authentication 접근
* 실제 사용자 데이터 읽기
* 실제 사용자 데이터 쓰기
* Migration 실행
* Production Rules 배포
* Production Functions 배포
* Production Index 배포
* Firebase Project ID 임의 변경

---

## 5. Legacy Metrics 처리 승인범위

다음 Legacy 값의 원자료·기존 저장값은 삭제하지 않는다.

* readiness
* bodyReadiness
* mentalReadiness
* strainReserve
* sceneTolerance
* sceneRisk
* sceneStrain
* 기존 Red·Orange·Yellow·Green
* 기존 Focus·Watch·OK

다만 다음 운영노출은 비활성화하도록 승인한다.

* Actor-facing 위험·적합성 표현
* Staff 위험등급
* Readiness 기반 배우 정렬
* Risk 기반 배우 정렬
* Report 위험집계
* Export 위험집계
* 촬영 투입 또는 고난도 장면 적합성 표현
* Prediction처럼 보이는 Insight

Legacy Data는 보존하되 `not for operational use` 상태로 격리한다.

Legacy Composite에서 Canonical Raw Field를 역산해서는 안 된다.

---

## 6. 테스트 승인

다음을 승인한다.

* `npm run lint`
* `npm test`
* `npm run build`
* Functions Build
* Firestore Rules Emulator Test
* Storage Rules Emulator Test
* Functions Local Integration Test
* Synthetic-only E2E Test

테스트 중 실제 Production Project 또는 실제 사용자 계정에 연결될 가능성이 있으면 즉시 중단하고 보고해야 한다.

---

## 7. 이번 승인에서 제외되는 작업

다음은 Step 1 이후 별도 승인 전까지 금지한다.

* Canonical Master Registry 구현
* Canonical Questionnaire 구현
* 새로운 Daily Check Field
* Direct Support Request Event
* Production Exposure Event
* Intervention Event
* Immediate Outcome
* Next-day Follow-up
* 신규 Trend Engine
* Personal Typical Range
* Composite Score
* Risk Threshold
* Prediction
* Actor Forecast
* Production 개인상태 View
* Actor PIN 재도입
* Legacy Data Migration
* Supabase 도입 또는 Backend 변경

---

## 8. 데이터 안전조건

* `.env` 내용은 출력하거나 Commit하지 않는다.
* Service Account Key를 출력하거나 Commit하지 않는다.
* `auth_export.json` 계열 파일은 열거나 Commit하지 않는다.
* 실데이터 Export는 열거나 Commit하지 않는다.
* `dist`, `functions/lib`, Emulator Data, Debug Log와 Screenshot은 Snapshot Commit에서 제외한다.
* 테스트는 Synthetic Data만 사용한다.
* Actor Health Record와 Emergency Contact를 테스트 출력에 포함하지 않는다.

---

## 9. 완료조건

다음을 모두 충족한 경우에만 `STEP 0.5 PASS`로 판정한다.

1. 안전한 작업 Branch 존재
2. 현재 변경사항 보존
3. UID-scoped Cache
4. 로그아웃·계정전환 Cache Cleanup
5. 서버 Service Consent 검증
6. 잘못된 Consent Version 거부
7. Profile PII Console Logging 제거
8. Actor 간 Avatar 접근 차단
9. Legacy Decision Metric 운영노출 차단
10. Readiness·Risk 기반 배우 정렬 제거
11. Actor-facing 촬영 적합성 문구 제거
12. Export의 Decision Metric 제거
13. 기존 Legacy Document 읽기 유지
14. Lint PASS
15. Unit Test PASS
16. Frontend Build PASS
17. Functions Build PASS
18. Rules Behavioral Test PASS
19. Integration Test 결과 보고
20. Firebase Deploy·Migration·실데이터 접근 없음

---

## 10. 승인 선언

나는 Actorlogy Product Owner로서 위 범위의 Step 0.5 Application·Firebase Local Rules·Test·Branch·Commit 작업을 명시적으로 승인한다.

본 승인은 Step 0.5 범위를 넘어서는 기능개발, 데이터 Migration, Production Deployment 또는 예측기능 개발을 승인하지 않는다.

**승인자:** 강민균
**상태:** APPROVED
