# Actor Questionnaire v1.2

## 시작 화면

오늘의 상태를 짧게 알려주세요.

Team CHIU가 필요한 지원을 준비하는 데 사용합니다.

약 20~30초 정도 걸립니다.

- 응답은 배우 본인과 승인된 Team CHIU만 확인
- Production에는 개인 응답 미제공
- 참여하지 않아도 촬영이나 지원에 불이익 없음

## Q1 수면시간

Field: `sleep_duration_min`

질문:

> 어젯밤 실제로 잔 시간은 총 얼마였나요?

입력:

- 시간과 분
- 15분 단위
- `기억나지 않음` 제공
- 0분과 Missing을 구분

## Q2 수면의 질

Field: `sleep_quality`

질문:

> 어젯밤 잠은 전반적으로 어떠셨나요?

척도:

1. 매우 좋지 않았어요
2. 좋지 않았어요
3. 보통
4. 좋았어요
5. 매우 좋았어요

## Q3 피로

Field: `fatigue`

질문:

> 지금 느끼는 전반적인 피로는 어느 정도인가요?

척도:

- 0: 전혀 피로하지 않음
- 5: 분명한 피로
- 10: 매우 심하게 피로

## Q4 신체 불편감

Field: `physical_discomfort`

질문:

> 지금 몸의 불편감은 어느 정도인가요?

설명:

통증, 근육의 뻐근함, 관절의 불편함처럼 몸에서 느껴지는 불편함을 포함합니다.

척도:

- 0: 불편감 없음
- 5: 분명한 불편감
- 10: 매우 큰 불편감

## Q5 부담·긴장

Field: `burden_tension`

질문:

> 지금 느끼는 부담이나 긴장은 어느 정도인가요?

설명:

촬영, 일정 또는 개인적인 상황에서 현재 느끼는 전반적인 부담을 선택해 주세요.

척도:

- 0: 부담이나 긴장 없음
- 5: 분명한 부담이나 긴장
- 10: 매우 큰 부담이나 긴장

기존 `stress` Field는 내부 호환을 위해 유지할 수 있으나 Actor 화면에서는 `부담이나 긴장`으로 표시한다.

## Q6 지원 요청

Field: `support_request`

질문:

> 오늘 Team CHIU가 확인하거나 도와줬으면 하는 것이 있나요?

선택:

- `none`: 없음
- `body_check`: 몸 상태나 불편한 부위 확인
- `recovery_support`: 회복·컨디션 관리
- `pre_shoot_preparation`: 촬영 전 준비 지원
- `talk_to_staff`: 직접 이야기하고 싶음
- `other`: 기타

규칙:

- `none`은 다른 선택과 동시에 선택할 수 없다.
- 명시적 지원 요청은 수치점수보다 운영상 우선한다.
- 의료 위험점수로 환산하지 않는다.

## Q7 전일 체감 활동부담

Field: `previous_day_perceived_load`

전날 촬영, 이동 또는 장거리 이동 등이 있었을 때만 표시한다.

질문:

> 어제 촬영·이동·운동을 포함한 전체 활동은 전반적으로 얼마나 힘들었나요?

설명:

가장 힘들었던 순간이 아니라 어제 하루 전체를 기준으로 선택해 주세요.

척도:

- 0: 휴식에 가까움
- 5: 힘든 편
- 10: 최대에 가까울 정도로 힘듦

금지:

- Session-RPE라고 표시
- 전체 현장 체류시간과 곱하기
- 촬영부담 점수로 사용
- 단독 FOCUS 생성
- 부상위험으로 표현

## Conditional Body Flow

다음 조건 중 하나이면 열린다.

- `physical_discomfort`가 1 이상
- `support_request`에 `body_check` 포함
- Actor가 직접 부위 추가 선택

### 부위

Field: `body_map_entries`

질문:

> 오늘 확인받고 싶은 부위는 어디인가요?

요구사항:

- 앞면과 뒷면
- Actor 기준 좌우
- 복수 부위
- 부위별 강도 0~10
- SVG Body Map
- Text List 완전 대체
- `body_registry_version` 저장
- `body_registry_hash` 저장

### 움직임 영향

Field: `movement_impact`

질문:

> 이 불편감 때문에 평소 움직임에 어느 정도 영향을 받고 있나요?

응답:

- `none`
- `slight`
- `clear`
- `major`

### 촬영 예상 영향

Field: `expected_shoot_impact`

질문:

> 현재 기준으로 이 불편감이 오늘 촬영 준비나 장면 수행에 어느 정도 영향을 줄 것 같나요?

응답:

- `none_expected`
- `slight_expected`
- `clear_expected`
- `major_expected`
- `schedule_unknown`

이 응답은 촬영 가능 여부 판정으로 사용하지 않는다.

### 확인 희망시간

Field: `preferred_check_time`

질문:

> 언제 확인받는 것이 좋나요?

응답:

- `as_soon_as_possible`
- `before_shoot`
- `during_break`
- `after_shoot`
- `discuss_with_staff`

### 선택 메모

Field: `actor_comment`

질문:

> 추가로 전달하고 싶은 내용이 있나요?

규칙:

- 선택 입력
- 최대 500자
- HTML과 Script 제거
- Runtime 자동판정에 사용하지 않는다.
- Analytics, Session Replay, Crash Payload에 전송하지 않는다.

## 제출

제출 전 Summary와 수정하기를 제공한다.

Server 확인 전에는 제출 완료로 표시하지 않는다.

Offline이면 다음과 같이 표시한다.

> 기기에 저장됨 · 전송 대기

Server 확인 후:

> 오늘의 체크를 제출했습니다.
>
> Team CHIU가 필요한 내용을 확인합니다.

Human Review 전 Actor에게 OK, WATCH, FOCUS, 내부 Threshold 또는 Rule Reason을 보여주지 않는다.
