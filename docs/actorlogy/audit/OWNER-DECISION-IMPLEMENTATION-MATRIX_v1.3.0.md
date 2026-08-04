# OWNER-DECISION-001 Implementation Matrix v1.3.0

- Document ID: `OWNER-DECISION-IMPLEMENTATION-MATRIX`
- Version: `1.3.0`
- Status: `ACTIVE_GOVERNANCE_MATRIX`
- Owner decision found: `YES`
- Product direction authority: `OWNER_APPROVED`
- Active implementation authority: `Manifest 1.3.0 allowlist`
- Active Manifest: `1.3.0`
- Real actor authorization: `NO`

## Authority model

`OWNER-DECISION-001`은 제품 오너가 승인한 제품·연구 방향을 기록하고
`HUMAN-APPROVAL-001`은 이를 v1.3 문서 거버넌스에 활성화한다. Product Direction과
Implementation Authority는 계속 분리하며 실제 배우 데이터의 근거가 아니다.

| Owner Decision area | Owner status | Active v1.2 relationship | v1.3 proposed class | Implementation effect now |
| --- | --- | --- | --- | --- |
| PCI 제품방향 | Approved | 검증되지 않은 종합점수 금지와 분리 | `AUTHORITATIVE_PRODUCT_DIRECTION` | 제품방향 활성, 계산 없음 |
| PCI Documentation | Approved | 연구·검증 문서 작성 가능 | `AUTHORITATIVE_PRODUCT_DIRECTION` | 문서화 허용 |
| PCI Synthetic·Shadow 평가 | Conditionally approved | Production 개인점수 금지 유지 | `RESEARCH_CANDIDATE` | 문서·Fixture 검증만, 계산·표시 금지 |
| Core Measurement 5개 | Approved | 이미 v1.2 Authoritative | `AUTHORITATIVE_CONTRACT` | 변경 없음 |
| Global Condition Anchor | Research candidate | v1.2 Core에서 readiness 제거 | `RESEARCH_CANDIDATE` | Daily Core 추가 금지 |
| Support Request 독립 Event | Approved | 직접 요청 우선과 호환 | `AUTHORITATIVE_CONTRACT` | Contract와 Synthetic Test 구현 가능 |
| Shooting Exposure | Research direction approved | `previous_day_perceived_load` 일부 호환 | `RESEARCH_CANDIDATE` | 신규 Field 수집 금지 |
| Intervention·Outcome | Approved | 이미 v1.2 허용범위 | `AUTHORITATIVE_CONTRACT` | Contract와 Synthetic Test 구현 가능 |
| Prediction R&D Roadmap | Owner approved | 예측기능 금지와 구분 필요 | `AUTHORITATIVE_PRODUCT_DIRECTION` | 모델·Feature 없음 |
| Prediction Data Contract | Candidate | Target·Privacy 미검증 | `RESEARCH_CANDIDATE` | Dataset·Label 생성 금지 |
| Real actor PCI | Not approved | Synthetic-only Gate 유지 | `REJECTED_FOR_CURRENT_STAGE` | 금지 |
| Actor-facing Prediction | Not approved | 예측 금지 유지 | `REJECTED` | 금지 |
| Injury Probability | Prohibited | v1.2 금지와 동일 | `REJECTED` | 금지 |
| Fit-to-shoot | Prohibited | v1.2 금지와 동일 | `REJECTED` | 금지 |
| Actor Ranking | Prohibited | v1.2 금지와 동일 | `REJECTED` | 금지 |
| Production Individual Score | Prohibited | v1.2 금지와 동일 | `REJECTED` | 금지 |

## Support Request contract boundary

| State | Meaning | Allowed result |
| --- | --- | --- |
| `daily_check_draft` | Core 작성 중 | 로컬 Draft, 제출 아님 |
| `daily_check_incomplete` | Required Core 미완료 | 정상 Submitted 아님 |
| `daily_check_submitted` | Required Core와 Version 검증 완료 | Daily Record 제출 |
| `support_event_submitted` | 독립 지원 요청 Server 확인 | Daily Check와 별도 Event |

Support Event는 PCI 또는 Staff composite와 독립이며 운영 Queue에서 직접 요청으로 우선한다.

## Field compatibility matrix

| Existing field/contract | Owner/candidate direction | Compatibility decision | Migration rule |
| --- | --- | --- | --- |
| `previous_day_perceived_load` | 촬영노출 확장 | 기존 Field 유지 | 문구·Anchor 변경 시 Questionnaire Version만 올리고 의미동등성 검증 |
| `readiness_feel` | `global_condition_anchor` | 동일 Field 아님 | Legacy 보존, rename/backfill 금지 |
| `stress` | `burden_tension` | Copy 변경 가능, 의미 자동동일시 금지 | `stress_legacy` 보존 |
| `soreness` | `physical_discomfort` | Scale·정의 Audit 필요 | `soreness_legacy` 보존 |
| `body_map_entries` | Candidate `body_region_entries` | 기존 Registry Code 우선 | Registry Version/Hash 없이 병합 금지 |
| `movement_impact` Code | Candidate 0–3 Scale | 동등성 미확인 | 기존 Code 유지 또는 새 Versioned Scale을 연구 후보로 분리 |
| `expected_shoot_impact` Code | Candidate 0–3 Scale | 동등성 미확인 | 기존 Code 유지 또는 새 Versioned Scale을 연구 후보로 분리 |

## Gate preservation

- 실제 배우 PCI: `BLOCKED`
- 실제 배우 Prediction: `BLOCKED`
- Prediction Model Training: `BLOCKED`
- Database Migration: `BLOCKED`
- Production Deployment: `BLOCKED`
- 실제 배우 데이터 사용: `BLOCKED`
