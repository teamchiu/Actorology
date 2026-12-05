# Actorlogy PCI Staged Authorization v1.3.0

- Document ID: `PCI-STAGED-AUTHORIZATION`
- Version: `1.3.0`
- Status: `AUTHORITATIVE_PRODUCT_DIRECTION_ACTIVE`
- Owner Decision: `OWNER-DECISION-001 v1.0.0`
- Active implementation baseline: `1.2.0`
- Real-data authorization: `NO`
- Effective date: `2026-07-24`
- Governance approval: `HUMAN-APPROVAL-001`

## 1. Authoritative product direction

제품 오너가 승인한 방향:

- 공식 명칭 후보: 개인 컨디션 지수 / Personal Condition Index
- Field Candidate: `personal_condition_index`
- 반복 자기보고를 개인 내에서 설명하기 위한 지수
- Driver, 변수별 원자료, Trend와 Data Sufficiency를 함께 제공
- 배우 간 비교, 작품 평균 비교와 순위 금지
- Production에 개인 PCI 비공개
- 의료·건강·부상위험·촬영 준비도·Fit-to-shoot·연기 수행능력으로 해석 금지
- 기존 readiness/recovery 값을 PCI로 rename 또는 재계산 금지
- 공식 계산을 도입한다면 서버 단일 Source of Truth와 Calculation Version 필수

분류: `AUTHORITATIVE_PRODUCT_DIRECTION`

이 분류는 현재 앱 계산이나 Actor-facing 표시를 승인하지 않는다.

## 2. Provisional equal-weight model

Calculation Candidate:

`PCI-PROVISIONAL-EQUAL-v1.0`

Candidate input:

- `sleep_quality`
- `fatigue`
- `physical_discomfort`
- `burden_tension`

제외:

- `sleep_duration_min`
- `global_condition_anchor`
- `support_request`
- Body/Impact
- Shooting Exposure
- Actor Comment
- Staff/Production 평가
- 다른 배우 데이터

분류: `RESEARCH_CANDIDATE`

허용되는 문서 활동:

- 수식과 대안모델 비교
- Synthetic Fixture 명세
- Masking·Sensitivity 분석계획
- UI Prototype 명세
- Cognitive Interview와 Validation Plan

현재 금지:

- 실제 계산코드
- Synthetic 또는 실제 Shadow Runtime 실행
- Actor-facing 표시
- 실제 배우 데이터 계산
- Threshold와 상태 Label
- Production 사용
- 과학적으로 검증됐다는 주장

## 3. Stages

| Stage | Owner direction | Current implementation authorization | Required evidence |
| --- | --- | --- | --- |
| Documentation | Approved | 제품방향·수식후보·검증계획 문서화 허용 | Version, 비의미, 금지선 |
| Synthetic design | Conditionally approved by owner | 문서·Fixture·Contract 검증만 허용 | Synthetic-only, 계산결과 비배포 |
| Shadow evaluation | Conditionally approved by owner | `BLOCKED` | 독립 전문가 Review, Synthetic Contract, rollback |
| Real actor pilot | Not approved | `BLOCKED` | Cognitive Interview, PIA, consent, access E2E, deletion/offline verification |
| Broader release | Not approved | `BLOCKED` | Pilot 결과와 별도 Owner/Governance 승인 |

## 4. Actor-facing policy

Actor-facing PCI는 제품방향에 포함되지만 현재 배포가 승인되지 않았다.

향후 승인 검토 시에도 다음을 동시에 표시해야 한다.

- 개별 Domain 원자료
- 변수별 최근 7일 Median과 Valid Count
- 변수별 최근 28개 유효기록 Median과 IQR
- Data Sufficiency
- Driver 설명
- 지원 요청과 처리상태

PCI 단독 Hero, 색상 위험등급, OK/WATCH/FOCUS, 보상·경쟁·순위 사용은 금지한다.

## 5. Gate

- External expert content validity: `NOT COMPLETE`
- Actor Cognitive Interview: `NOT COMPLETE`
- Low-score anxiety assessment: `NOT COMPLETE`
- Response distortion assessment: `NOT COMPLETE`
- Privacy Impact Assessment: `NOT COMPLETE`
- Consent review: `NOT COMPLETE`
- Access-control E2E: `NOT COMPLETE`
- Deletion/Restore verification: `NOT COMPLETE`
- Offline Threat Model: `NOT COMPLETE`
- Real actor pilot authorization: `NO`

## 6. Rollback and legacy

- Feature Flag 없이 활성화하지 않는다.
- 기존 Record를 재계산하지 않는다.
- Candidate 결과를 기존 readiness/recovery Field에 저장하지 않는다.
- 계산 Version별 결과를 분리하고 원자료를 보존한다.
- Rollback은 Flag 비활성화이며 Submitted Record를 삭제하지 않는다.
