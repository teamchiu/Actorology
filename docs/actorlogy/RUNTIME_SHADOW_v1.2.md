# Runtime Shadow v1.2

## 목적

Staff가 먼저 확인할 대상을 놓치지 않도록 돕는 운영 신호다.

의료진단, 부상예측, 촬영 적합성 판정이 아니다.

## 결과

- `provisional_ok`
- `provisional_watch`
- `provisional_focus`
- `unable_to_assess`

## 처리 순서

1. Required 입력, Range, Version과 Hash를 검증한다.
2. 검증 실패 시 `unable_to_assess`로 처리한다.
3. Signal을 `underlying_domain`에 매핑한다.
4. 같은 Domain 안에서 Absolute, Trend, Body Signal을 병합한다.
5. FOCUS Signal이 있으면 `provisional_focus`로 처리한다.
6. 서로 다른 WATCH Domain이 2개 이상이면 `provisional_focus`로 처리한다.
7. WATCH Domain이 하나면 `provisional_watch`로 처리한다.
8. Signal이 없으면 `provisional_ok`로 처리한다.
9. Open Event는 Decision과 분리해 Queue 최상단에 둔다.
10. Human Review 전 Actor에게 결과를 노출하지 않는다.

## Domain

- `sleep`: `sleep_duration_min`, `sleep_quality`
- `fatigue`: `fatigue`
- `body`: `physical_discomfort`, `body_map_entries`, `movement_impact`, `expected_shoot_impact`
- `burden`: `burden_tension`
- `prior_load`: `previous_day_perceived_load`

같은 Domain의 여러 Signal을 서로 다른 Domain으로 중복 계산하지 않는다.

## Threshold

- 임상 Cutoff가 아닌 provisional operational hypothesis다.
- Magic Number를 코드 곳곳에 넣지 않는다.
- Versioned Configuration Bundle로 관리한다.
- 기존 앱 Threshold를 먼저 Audit한다.
- 새로운 Threshold를 임의로 만들지 않는다.
- Shadow Replay 중 Actor 상태에 사용하지 않는다.

`previous_day_perceived_load`가 8 이상이면 `prior_load` WATCH 후보가 될 수 있으나 단독 FOCUS는 금지한다.

명시적 배우 요청과 `as_soon_as_possible`은 수치집계와 별개로 Staff Queue에 우선 표시한다.

System FOCUS는 Event를 자동 생성하지 않는다.

배우가 직접 요청한 경우에는 Event를 생성할 수 있다.

## Human Review 상태

- `confirmed`
- `raised`
- `lowered`
- `unable_to_assess`

System 결과와 Human Final 결과를 모두 보존한다.
