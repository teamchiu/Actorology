# PREDICTION-DATA-CONTRACT-001 v1.3.0 Disposition

Status: `DATA_RESEARCH_INVENTORY_ONLY_PREDICTION_NOT_AUTHORIZED`

## Decision

상태 저하, 피로 증가, 반복 불편감 또는 지원 필요 가능성을 예측하는 제품·Staff Shadow·Actor 기능은
현재 범위에서 만들지 않는다. 이 문서는 데이터 관계의 연구용 인벤토리이며 Label 생성이나 모델학습을 승인하지 않는다.

## Candidate temporal linkage

```text
prior exposure record
→ daily state source record
→ support request event
→ staff review event
→ support event
→ outcome event
→ next valid daily state source record
```

각 Link는 `source_record_id`, `record_version`, `observed_at`, `project_timezone`,
`operational_day_id`, `linkage_method`, `linkage_quality`를 가진다.

## Prohibited targets

- `injury_probability`
- `fit_to_shoot`
- `medical_risk`
- `performance_failure`
- `disease_probability`
- `casting_suitability`
- `employment_suitability`

## Unapproved target ideas

`next_day_condition_decline`, `next_day_fatigue_increase`, `repeated_discomfort`,
`next_day_support_request`, `unresolved_follow_up`, `personal_baseline_deviation`은 정의되지 않은 연구 아이디어다.
Threshold, Time Horizon, Label Source, Missingness와 Actionability가 확정되기 전 Contract Field가 아니다.

## Privacy constraints

- 실제 배우 데이터로 Dataset을 만들지 않는다.
- 연구목적, 법적 근거, 보존기간, 철회·삭제 영향, 재식별 위험을 먼저 승인받는다.
- Actor 단위 Split이 필요하다는 문구만으로 Privacy Gate가 충족되지 않는다.
- Model 결과를 Production 또는 고용·캐스팅 의사결정에 사용하지 않는다.

