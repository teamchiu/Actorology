# ACTORLOGY · OWNER-DECISION-001

## Personal Condition Index and Longitudinal Prediction Product Direction

**Program:** Project Aristotle v2  
**Product:** Actorlogy  
**System:** Actor Performance Operating System, APOS  
**Document ID:** OWNER-DECISION-001  
**Version:** 1.0.0  
**Status:** Product Owner Approved · `NOT IMPLEMENTATION AUTHORITY`  
**Owner:** TEAM CHIU  
**Approver:** Kang Min-gyun, TEAM CHIU Product Owner  
**Effective Date:** 2026-07-23  
**Classification:** TEAM CHIU Internal Restricted

> [!IMPORTANT]
> 이 문서는 제품 오너의 제품·연구 방향을 기록한다. 현재 `docs/actorlogy/spec-manifest.json`의
> implementation allowlist에 포함되지 않으며, Active Authoritative Version 1.2.0이나 상위
> `AGENTS.md` 규칙을 변경하지 않는다. 따라서 PCI 계산·Actor-facing PCI·Prediction 구현 또는
> 실제 배우 데이터 사용의 근거로 사용할 수 없다. 상위 규칙 변경과 별도 Governance Promotion이 필요하다.

---

# 1. 결정 목적

본 문서는 Actorlogy의 개인 컨디션 지수와 장기 예측 연구방향에 대한 제품 오너의 공식 결정을 기록한다.

본 결정은 현재 v1.2의 개인정보·접근통제·배우 보호·촬영 가능판정 금지·부상확률 금지 원칙을 폐기하지 않는다.

본 결정은 다음 두 가지를 구분한다.

1. Actorlogy의 공식 제품방향과 연구방향
2. 실제 배우 데이터 및 배우용 기능의 배포 승인

제품방향의 승인이 실제 배우 대상 기능의 즉시 배포를 의미하지 않는다.

---

# 2. 제품 오너 공식 결정

## 2.1 개인 컨디션 지수

Actorlogy는 배우의 반복 자기보고 데이터를 요약하는 개인 컨디션 지수를 공식 제품방향으로 채택한다.

공식 명칭:

- 한국어: 개인 컨디션 지수
- 영어: Personal Condition Index
- Field Candidate: `personal_condition_index`

개인 컨디션 지수는 다음을 목적으로 한다.

- 배우 자신의 상태 이해
- 장기간 기록의 사용자 가치 제공
- 개인 내 변화 확인
- 점수에 영향을 준 주요 요인 설명
- TEAM CHIU와 배우 사이의 대화 지원
- 7일·28일 개인 추세 제공
- 개인별 반복 패턴 탐색

개인 컨디션 지수는 다음을 의미하지 않는다.

- 종합 건강상태
- 의료적 건강점수
- 촬영 준비도 백분율
- 촬영 가능 여부
- 연기 수행능력
- 부상 가능성
- 의료적 위험도
- 정상·비정상
- 고용·계약·캐스팅 적합성

따라서 모든 0–100 형식 자체를 금지하는 정책은 제품방향에서 수정한다.

새로운 정책:

> 검증되지 않은 Recovery, Readiness, Health Risk, Injury Risk 및 Fit-to-shoot Score는 금지한다.
> 명확하게 정의되고 Version 관리되는 자기보고 기반 Personal Condition Index는 연구·검증 및
> 단계별 승인 조건 아래 허용한다.

## 2.2 개인 컨디션 지수의 승인단계

개인 컨디션 지수는 다음 단계로 분리한다.

### Stage 1 — Documentation and Research

상태: `APPROVED`

허용:

- 질문과 Field 정의
- 계산후보 비교
- Synthetic Fixture
- 데이터 충분도 기준
- Driver 정의
- 배우 결과화면 Prototype
- Validation Plan

### Stage 2 — Synthetic and Shadow

상태: `CONDITIONALLY APPROVED`

필수조건:

- Feature Flag
- Synthetic Data
- Calculation Version
- Rollback
- 기존 데이터 보존
- 서버 단일 계산설계
- Threshold를 과학적 Cutoff로 주장하지 않음

### Stage 3 — Real Actor Pilot

상태: `NOT YET APPROVED`

필수 선행조건:

- 외부 전문가 내용타당도 검토
- 배우 Cognitive Interview
- PCI 설명 이해도 평가
- 낮은 점수에 대한 불안 평가
- 좋은 점수를 선택하려는 응답왜곡 평가
- 개인정보 영향평가
- 실제 배우 동의문 검토
- 접근권한 E2E
- 삭제·Restore 검증
- Offline Threat Model
- Pilot 책임자 승인

### Stage 4 — Broader Actor-facing Release

상태: `NOT APPROVED`

Pilot 결과에 따른 별도 제품 오너 승인이 필요하다.

---

# 3. Core Measurement 결정

Actorlogy의 공식 Daily Measurement Domain은 다음 다섯 개다.

1. `sleep_duration_min`
2. `sleep_quality`
3. `fatigue`
4. `physical_discomfort`
5. `burden_tension`

수면시간은 반드시 수집한다.

다만 초기 개인 컨디션 지수 계산에 포함할지 여부는 별도 모델 검증으로 결정한다.

기존 `stress`와 `soreness`는 삭제하지 않고 Legacy로 보존한다.

---

# 4. Global Condition Anchor

`global_condition_anchor`는 연구·검증 후보로 승인한다.

목적:

- 배우가 직접 느끼는 전반적 상태 기록
- 계산지수와 직접 자기평가의 관계 검토
- 개인 컨디션 지수가 놓치는 요인 탐색

규칙:

- 초기 PCI 계산에 포함하지 않는다.
- 촬영 준비도를 묻지 않는다.
- 촬영 가능성을 묻지 않는다.
- 기존 `readiness_feel`과 동일 Field로 사용하지 않는다.
- 전문가 검토와 배우 Cognitive Interview 전 공식 Core로 승격하지 않는다.

상태: `RESEARCH CANDIDATE`

---

# 5. TEAM CHIU 지원 요청

배우의 TEAM CHIU 지원 요청은 Daily Measurement와 독립적인 운영 Event다.

배우는 Daily Check Core가 완성되지 않았더라도 지원 요청을 전송할 수 있어야 한다.

처리 원칙:

- Core 완료: Daily Check Submitted
- Core 미완료: Daily Check Draft 또는 Incomplete
- 지원 요청 전송: Independent Support Event Submitted

지원 요청은 PCI 계산에 포함하지 않는다.

지원 요청은 PCI와 관계없이 운영상 우선한다.

상태:

- `PRODUCT DIRECTION APPROVED`
- `IMPLEMENTATION CONTRACT PENDING`

---

# 6. 촬영노출 데이터

촬영노출 데이터 축적은 공식 제품·연구방향으로 승인한다.

포함 후보:

- 기존 `previous_day_perceived_load`
- 현장 체류시간
- 야간·밤샘
- 액션·와이어
- 장시간 대기
- 반복 테이크
- 장시간 이동
- 의상 부담
- 신발 부담
- 더위·추위
- 일정 지연

초기에는 주관적 부담과 현장 체류시간을 곱한 Composite Shooting Load를 생성하지 않는다.

Field 명칭과 Scale은 기존 v1.2 계약과의 Compatibility 검토 후 확정한다.

상태:

- `RESEARCH AND LONGITUDINAL DATA DIRECTION APPROVED`
- `LIVE CONTRACT PENDING`

---

# 7. Intervention and Outcome

TEAM CHIU의 지원과 Outcome 기록을 공식 제품범위에 포함한다.

최소 포함:

- 배우 지원 요청
- 담당자 지정
- 직접 확인
- 지원유형
- 지원 전후 불편감
- 지원 전후 움직임 변화
- 배우가 느낀 도움 정도
- Follow-up
- 다음날 반응 연결

목적:

- TEAM CHIU 운영
- 지원결과 확인
- 개인별 패턴 발견
- 향후 개인화
- 장기 예측 연구

상태:

- `PRODUCT DIRECTION APPROVED`
- `IMPLEMENTATION CONTRACT PENDING`

---

# 8. 장기 예측 연구방향

Actorlogy는 장기적으로 개인별 상태변화와 TEAM CHIU 지원 필요 가능성을 예측하는 연구를 공식 로드맵에 포함한다.

초기 연구 Target Candidate:

- 다음날 개인 컨디션 저하
- 다음날 피로 증가
- 동일 부위 불편감 반복
- TEAM CHIU 지원 요청
- 미완료 Follow-up
- 개인 기준범위 이탈

현재 승인되지 않은 Target:

- 부상확률
- 질환 발생확률
- 촬영 가능·불가능
- 의료적 위험도
- 연기 수행 실패

예측 연구단계:

1. Research Inventory
2. Prediction Data Contract
3. Retrospective Analysis
4. Staff-only Shadow Model
5. Prospective Validation
6. Actor-facing Use Review

실제 예측결과를 앱에 표시하는 것은 별도 제품 오너 승인이 필요하다.

상태:

- `R&D DIRECTION APPROVED`
- `MODEL DEVELOPMENT NOT APPROVED`
- `ACTOR-FACING PREDICTION NOT APPROVED`

---

# 9. 유지되는 금지정책

다음 정책은 계속 유지한다.

- 배우 간 점수비교
- 배우 순위
- 작품평균 대비 배우 순위
- Production 개인점수
- Production 개인응답
- 부상확률
- 촬영 가능·불가능 판정
- 연기 수행능력 점수
- 자동 의료판정
- Human Review 전 배우용 OK·WATCH·FOCUS
- 실제 배우 데이터 Gate 우회
- 기존 데이터 파괴적 재계산
- 이름 기반 내부 권한 Key

---

# 10. PCI와 Staff Shadow Signal 분리

개인 컨디션 지수와 Staff Shadow Signal은 서로 다른 목적의 결과다.

## 개인 컨디션 지수

목적:

- 배우 자기이해
- 개인 변화
- 기록 지속 가치
- 설명 가능한 상태요약

## Staff Shadow Signal

목적:

- TEAM CHIU 확인 우선순위 보조
- Human Review 전 내부운영

PCI는 Actor-facing으로 연구·검증할 수 있다.

Staff Shadow Signal은 Human Review 전 배우에게 확정상태로 표시하지 않는다.

PCI가 Staff Shadow State 비노출 정책을 우회한다고 해석하지 않는다.

---

# 11. 문서 우선순위

본 OWNER-DECISION-001은 제품방향과 연구방향에 대한 Product Owner Decision Record다.

현재 Active Manifest와 상위 작업규칙이 변경되기 전에는 implementation authority가 아니다.

본 문서만으로 다음을 허용하지 않는다.

- 실제 배우 PCI 배포
- 실제 배우 Prediction
- Firebase 변경
- Database Migration
- 기존 Record 재계산
- Production 개인점수

구현 및 실제 데이터 적용은 각 Stage Gate의 승인문서를 별도로 필요로 한다.

---

# 12. 최종 승인상태

- PCI Product Direction: `APPROVED BY PRODUCT OWNER`
- PCI Documentation: `APPROVED BY PRODUCT OWNER`
- PCI Synthetic Evaluation: `CONDITIONALLY APPROVED BY PRODUCT OWNER`
- PCI Real Actor Pilot: `NOT APPROVED`
- PCI Broader Release: `NOT APPROVED`
- Global Condition Anchor: `RESEARCH CANDIDATE`
- Support Request Independent Event: `APPROVED IN PRINCIPLE`
- Shooting Exposure: `RESEARCH DIRECTION APPROVED`
- Intervention and Outcome: `PRODUCT DIRECTION APPROVED`
- Prediction R&D Roadmap: `APPROVED BY PRODUCT OWNER`
- Prediction Model Development: `NOT APPROVED`
- Actor-facing Prediction: `NOT APPROVED`
- Injury Probability: `PROHIBITED`
- Fit-to-shoot: `PROHIBITED`
- Actor Ranking: `PROHIBITED`
- Production Individual Score: `PROHIBITED`

## Governance activation status

- Active Manifest inclusion: `NO`
- Implementation authority: `NO`
- Active authoritative version changed: `NO`
- App implementation authorized: `NO`
- Real actor data authorized: `NO`

---

# 13. 최종 선언

Actorlogy는 배우의 상태를 단순히 기록하는 앱이 아니다.

과학적 근거 기반 질문, 개인 변화, 촬영노출, TEAM CHIU 지원과 결과를 연결해 배우의 자기이해와 현장 지원을 향상시키고 장기적으로 개인별 상태변화와 지원 필요 가능성을 연구하는 Actor Performance Intelligence System이다.

이 제품방향은 제품 오너 결정으로 기록한다.

실제 배우 적용과 예측기능의 배포는 검증과 별도 승인 전까지 허용하지 않는다.

`OWNER-DECISION-001 · v1.0.0 · PRODUCT OWNER APPROVED · NOT IMPLEMENTATION AUTHORITY`
