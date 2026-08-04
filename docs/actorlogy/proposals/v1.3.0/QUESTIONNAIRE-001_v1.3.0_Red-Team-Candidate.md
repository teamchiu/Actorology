# QUESTIONNAIRE-001 v1.3.0 Red-Team Candidate

Status: `NOT IMPLEMENTATION AUTHORITY`

## Purpose

배우가 짧은 자기보고로 현재 상태와 필요한 지원을 전달한다. 이 문서는 진단, 치료, 부상예측,
촬영 가능성 판정, 배우 간 비교 또는 종합 건강점수를 정의하지 않는다.

## Daily State candidate

| Sequence | Question ID | Field | Copy | Response | Candidate status |
| --- | --- | --- | --- | --- | --- |
| 1 | `Q-SLEEP-DURATION` | `sleep_duration_min` | 지난밤 실제로 잠든 시간은 총 얼마나 되었나요? | 0–1440분, 기억나지 않음 | 기존 v1.2 문구 검증 필요 |
| 2 | `Q-SLEEP-QUALITY` | `sleep_quality` | 오늘 일어났을 때, 지난밤 수면의 질은 어땠나요? | 1–5 | 문구 변경 인지면담 필요 |
| 3 | `Q-FATIGUE` | `fatigue` | 지금 전반적으로 느끼는 피로는 어느 정도인가요? | 0–10 | 호환 후보 |
| 4 | `Q-PHYSICAL-DISCOMFORT` | `physical_discomfort` | 지금 몸의 불편감은 어느 정도인가요? | 0–10 | 호환 후보 |
| 5 | `Q-BURDEN-TENSION` | `burden_tension` | 지금 오늘의 촬영이나 현장활동을 생각했을 때, 부담이나 긴장은 어느 정도인가요? | 0–10 | 문구 변경 인지면담 필요 |
| 6 | `Q-SUPPORT-REQUEST` | `support_request` | 오늘 TEAM CHIU에게 확인받거나 도움받고 싶은 것이 있나요? | 코드 복수선택 | 독립 운영입력 |

## Support Request candidate codes

- `none`
- `body_check`
- `fatigue_recovery_check`
- `pre_shoot_preparation`
- `between_scene_check`
- `post_shoot_recovery`
- `costume_footwear_support`
- `talk_to_staff`
- `other`

`none`은 다른 값과 동시에 사용할 수 없다. 지원 요청은 수치점수로 변환하지 않는다.

## Conditional Body branch

다음 중 하나이면 표시 후보가 된다.

- `physical_discomfort >= 1`
- `support_request`에 `body_check` 포함
- 배우가 직접 부위 추가 CTA를 선택

후보 입력:

- `body_region_entries`
- `region_discomfort_intensity`
- `movement_impact`
- `expected_shoot_impact`
- `preferred_check_time`
- `actor_comment`

Body Map은 동일 Code를 쓰는 Text List로 완전히 대체할 수 있어야 하며 좌우는 배우 본인 기준이다.
최대 3개 제한은 검증 전 확정하지 않는다.

## Global Condition Anchor

`global_condition_anchor`는 Daily Core에 추가하지 않는다. 별도 연구 프로토콜과 동의 아래 수집할 수 있는
Validation Candidate로만 남긴다. 기존 `readiness_feel`을 이름만 바꾸지 않는다.

## Previous-day exposure

v1.2 `previous_day_perceived_load`와 첨부안 `previous_day_perceived_exertion`의 의미 동등성이 확인되지 않았다.
신규 이름 변경이나 Backfill은 금지한다. 촬영일 여부와 운영일 계약이 검증된 연구환경에서만 비교한다.

## Submission and Missing

- 기본값과 이전 응답을 사전선택하지 않는다.
- 실제 0과 Missing을 구분한다.
- 지원 요청은 Daily Measurement Record와 분리된 운영 Event로 제출할 수 있는 계약을 우선 검토한다.
- 이 후보 문서는 v1.2 Required Core를 Partial Daily Record로 바꾸지 않는다.
- Server 확인 전 제출 완료로 표시하지 않는다.
- Offline은 `기기에 저장됨 · 전송 대기`로 표시한다.

## Prohibited output

- 개인 컨디션 지수
- Recovery/Readiness/Wellness composite
- OK/WATCH/FOCUS의 Actor 자동표시
- 정상·비정상
- 부상 가능성
- 촬영 가능성
- 다른 배우 또는 작품 평균과의 비교

