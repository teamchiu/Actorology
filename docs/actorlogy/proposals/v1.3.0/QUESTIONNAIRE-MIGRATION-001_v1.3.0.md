# QUESTIONNAIRE-MIGRATION-001 v1.3.0 Candidate

Status: `PLAN_ONLY_NO_MIGRATION_AUTHORIZED`

## Feature flags

- `questionnaire_v1`
- `questionnaire_v1_2`
- `questionnaire_v1_3_candidate`
- `runtime_legacy`
- `runtime_shadow_v1_2`
- `report_legacy`
- `report_v1_2`

`questionnaire_v1_3_candidate`는 Synthetic Contract 환경에서만 사용할 수 있고 기본값은 `false`다.

## Preserve

- `readiness_feel`
- `readiness_score`
- `recovery_score`
- `stress`
- `soreness`
- `yesterday_rpe`
- `status_color`
- 기존 Runtime Result

## Rules

- 기존 Record를 신규 Field로 이름만 바꾸지 않는다.
- `previous_day_perceived_load`와 `previous_day_perceived_exertion`을 같은 의미로 간주하지 않는다.
- `body_map_entries`와 후보 `body_region_entries`를 Registry 검증 없이 병합하지 않는다.
- 기존 Composite를 PCI 또는 다른 명칭으로 재계산하지 않는다.
- Submitted Record를 덮어쓰지 않는다.
- Amendment는 원본, 사유, 수정자, 수정시각과 Version을 보존한다.
- 실제 데이터 Backfill 또는 Migration을 실행하지 않는다.
- Rollback은 Candidate Flag만 끄며 데이터를 삭제하지 않는다.

## Earliest safe slice

Synthetic Data에서 `support_request` 독립 Event Contract와 Missing/Offline 상태만 시험한다.
Daily 질문 UI와 Runtime 계산은 동시에 교체하지 않는다.

