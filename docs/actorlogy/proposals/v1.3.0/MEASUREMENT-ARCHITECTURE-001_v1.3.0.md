# MEASUREMENT-ARCHITECTURE-001 v1.3.0 Candidate

Status: `NOT IMPLEMENTATION AUTHORITY`

## Candidate layers

1. `Daily State`: 수면시간, 수면의 질, 피로, 신체 불편감, 부담·긴장의 원자료.
2. `Operational Request`: 배우의 직접 지원 요청과 희망 확인시간.
3. `Conditional Body Context`: 부위, 부위별 불편감, 움직임 영향, 예상 촬영 영향.
4. `Shooting Exposure Research`: 전일 체감 활동부담과 검증된 운영 Context.
5. `Intervention and Outcome`: Staff 확인, 지원, Outcome, Follow-up.
6. `Longitudinal Description`: 변수별 개인 내 Median, IQR, 유효기록 수와 Workflow Timeline.

## Separation requirements

- Layer 1 원자료를 하나의 점수로 합하지 않는다.
- Layer 2는 모든 수치보다 독립적으로 전달한다.
- Layer 3 단일 신호가 composite에 가려지지 않게 한다.
- Layer 4는 인과관계나 위험 예측으로 표현하지 않는다.
- Layer 5는 의료진단·처방 Code를 사용하지 않는다.
- Layer 6은 개인 내 기술통계만 제공한다.

## Record identity candidate

`actor_id + project_id + operational_day_id`

`operational_day_id`는 아직 Open Decision이다. Call Date, 프로젝트 현지 날짜, 자정 초과 촬영을 포함한
정의와 생성권한을 별도 운영 계약으로 확정해야 한다.

## Version fields

- `questionnaire_version`
- `scale_version`
- `body_registry_version`
- `body_registry_hash`
- `runtime_bundle_version`
- `runtime_mode`
- `report_version`
- `actor_visibility_policy`
- `record_version`

## Non-goals

이 아키텍처는 개인 컨디션 지수, 미래 상태 예측, 부상확률, 촬영 적합성 또는 배우 순위를 허용하지 않는다.

