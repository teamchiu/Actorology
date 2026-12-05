# SHOOTING-EXPOSURE-001 v1.3.0 Candidate

Status: `RESEARCH_ONLY_NOT_IMPLEMENTATION_AUTHORITY`

## Purpose

촬영 Context와 다음날 자기보고의 시간적 연속성을 연구하기 위한 후보 구조다. 인과관계, 촬영난이도,
배우 수행능력 또는 위험을 산출하지 않는다.

## Candidate fields

- `operational_day_id`
- `project_local_date`
- `project_timezone`
- `call_date`
- `eligible_work_day`
- `previous_day_perceived_load`
- `set_duration_min`
- `context_tags`
- `exposure_source`
- `exposure_recorded_at`
- `recall_delay_hours`

## Candidate tags

`night_shoot`, `overnight_shoot`, `early_call`, `long_shoot_day`, `action_scene`,
`stunt_or_wire`, `repeated_take`, `long_wait`, `schedule_delay`, `long_travel`,
`heavy_costume`, `restrictive_costume`, `footwear_load`, `heat_exposure`,
`cold_exposure`, `rain_or_wet`, `vehicle_scene`, `water_scene`,
`emotional_intensity`, `other`.

## Rules

- 배우에게 매일 모든 Tag를 강제하지 않는다.
- 승인된 일정정보, TEAM CHIU 확인, 배우 수정의 출처를 구분한다.
- 현장 체류시간은 실제 신체 활동시간과 동일하지 않다.
- 체감 활동부담과 시간을 곱한 composite를 생성하지 않는다.
- v1.2 `previous_day_perceived_load`를 새 Field로 소급 변경하지 않는다.
- Context와 다음날 상태의 연관성을 원인으로 표현하지 않는다.
- 이 구조를 Prediction Feature로 운영 사용하지 않는다.

## Open decisions

- Eligible Work Day 권위 Source
- Overnight operational day 경계
- Context Tag 정확도와 배우 수정권
- Production 원천정보의 최소수집·보존기간
- 촬영 Context의 민감정보 분류

