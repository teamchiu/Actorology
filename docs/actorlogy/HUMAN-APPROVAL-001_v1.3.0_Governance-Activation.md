# Actorlogy Human Approval 001 — v1.3.0 Governance Activation

- Document ID: `HUMAN-APPROVAL-001`
- Version: `1.3.0`
- Status: `APPROVED_AND_ACTIVE`
- Approver: `Kang Min-gyun, TEAM CHIU Product Owner`
- Effective date: `2026-07-24`
- Scope: `DOCUMENTATION_GOVERNANCE_ONLY`
- App implementation authorized by this record: `NO`
- Real actor data authorized: `NO`

## Approval

Product Owner는 `OWNER-DECISION-001`의 제품방향을 재심사하거나 거부하지 않고 Actorlogy v1.3
문서 거버넌스에 반영하도록 승인한다. 이 승인은 다음 분류, 우선순위, Manifest 1.3.0 활성화,
Actorlogy Managed Block, 현재 `CODEX_HANDOFF`와 v1.3 거버넌스 문서의 정합성 갱신을 승인한다.

- `AUTHORITATIVE_PRODUCT_DIRECTION`
- `AUTHORITATIVE_CONTRACT`
- `AUTHORITATIVE_PROVISIONAL`
- `RESEARCH_CANDIDATE`
- `LEGACY`
- `SUPERSEDED`
- `REJECTED`

## Activated product direction

- Personal Condition Index의 정의와 금지해석
- PCI와 Staff Shadow Signal의 분리
- Driver, 변수별 원자료, 7일·28일 Trend와 Data Sufficiency 제공원칙
- 배우 간 비교, Actor Ranking과 Production 개인점수 금지
- Prediction R&D 문서화 방향
- 실제 예측기능 전 Validation Gate

PCI의 제품방향 승인은 PCI 계산식, 실제 배우 계산, Actor-facing 표시 또는 Production 사용 승인이 아니다.

## Activated contracts

- Independent Support Request Event
- `daily_check_incomplete`와 `support_event_submitted`의 분리
- Support Request가 PCI 계산과 독립적이라는 원칙
- Intervention and Outcome Workflow

## Research candidates only

- `PCI-PROVISIONAL-EQUAL-v1.0`
- `global_condition_anchor`
- 신규 Shooting Exposure Field와 Scale
- Prediction Predictor, Target와 Data Contract
- 배우용 예측문구
- PCI Threshold와 색상구간
- Body Field, Registry와 Scale 변경

Research Candidate는 implementation allowlist와 분리하며 실제 데이터·Live Runtime·Production 기능의
근거로 사용할 수 없다.

## Preserved gates and prohibitions

- v1.2 Safety, Privacy와 Access Control Gate 유지
- 실제 배우 PCI와 Actor-facing PCI 미승인
- Prediction Model, 모델학습과 실제 Prediction 미승인
- Actor-facing Prediction 금지
- Injury Probability와 Fit-to-shoot 금지
- Actor Ranking과 Production Individual Score 금지
- 실제 배우 데이터 접근, 기존 Record 재계산과 Migration 실행 금지
- 앱, Firebase, Firestore, Cloud Functions와 Database 변경 미승인
- Commit, Push, PR, Merge와 Deploy 미승인

## Approval source

이 기록은 Product Owner가 Actorology Repository에서 승인된 v1.3 문서 거버넌스를 활성화하도록 내린
명시적 Repository 작업 지시를 문서화한다. 승인 범위는 `AGENTS.override.md`보다 넓게 해석하지 않는다.
