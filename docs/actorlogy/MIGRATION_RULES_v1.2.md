# Migration Rules v1.2

## Feature Flags

- `questionnaire_v1`
- `questionnaire_v1_2`
- `runtime_legacy`
- `runtime_shadow_v1_2`
- `report_legacy`
- `report_v1_2`

## 신규 Record 저장값

- `questionnaire_version`
- `scale_version`
- `body_registry_version`
- `body_registry_hash`
- `runtime_bundle_version`
- `runtime_mode`
- `actor_visibility_policy`

## Legacy Field

### `readiness_feel`

- 신규 v1.2 입력을 중단한다.
- 기존 값을 삭제하지 않는다.
- 과거 Version에서만 표시한다.
- 신규 척도로 변환하지 않는다.

### `yesterday_rpe`

- 기존 의미와 사용처를 먼저 Audit한다.
- 안전한 경우 `previous_day_perceived_load` 신규 Field를 도입한다.
- 기존 값을 똑같은 의미로 간주해 이름만 바꾸지 않는다.

### `soreness`

- 기존 Scale과 정의를 Audit한다.
- Actor Copy는 `physical_discomfort`를 사용한다.
- 호환성 검증 없이 자동 Merge하지 않는다.

### `stress`

- 내부 Field를 유지할 수 있다.
- Actor Copy는 `burden_tension`을 사용한다.
- 정신건강 Screening으로 해석하지 않는다.

## Legacy Composite Score

- 기존 DB 값을 즉시 삭제하지 않는다.
- 신규 v1.2 데이터 계산 중단을 우선한다.
- Legacy Feature Flag로 격리한다.
- 충분한 검증 없이 제거하거나 재해석하지 않는다.

## Migration 원칙

- 기존 Record를 직접 덮어쓰지 않는다.
- Backfill은 원본과 변환 결과를 분리한다.
- 변환 규칙과 실행 버전을 저장한다.
- Rollback 계획 없이 Migration을 실행하지 않는다.
- 실제 데이터 Migration 전에 Synthetic 사본으로 검증한다.
- 이 문서는 Migration 실행을 승인하지 않는다.
