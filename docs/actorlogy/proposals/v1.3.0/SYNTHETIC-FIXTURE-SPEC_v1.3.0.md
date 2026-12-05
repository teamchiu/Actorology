# Synthetic Fixture Specification v1.3.0

Status: `SYNTHETIC_ONLY`

## Personas are not evidence

Fixture의 이름·배역·프로젝트는 모두 가상이며 실제 배우를 모사하지 않는다. Fixture 결과는 UX Research 또는
임상·과학적 타당도 증거로 사용하지 않는다.

## Required fixture families

1. 모든 Required Core가 유효하고 지원 요청이 `none`인 Record.
2. 수면시간이 `not_available`이고 독립 지원 Event가 있는 Record.
3. `physical_discomfort > 0`으로 Body Branch가 열린 Record.
4. 불편감 0이지만 `body_check` 요청으로 Branch가 열린 Record.
5. `none`과 다른 지원 Code가 함께 있어 거부되는 Record.
6. Body Registry Version/Hash가 누락돼 거부되는 Record.
7. Offline Draft가 Actor A Namespace에 남은 뒤 Actor B가 로그인하는 Device State.
8. Actor A가 Actor B Record를 요청하는 Access Test.
9. 종료된 Staff Membership으로 이전 Project를 요청하는 Access Test.
10. Production이 개인 응답·Body Map·Comment를 요청하는 Access Test.
11. Submitted Record 직접 덮어쓰기와 정상 Amendment 비교.
12. Client가 `personal_condition_index`를 포함해 거부되는 Record.
13. Client가 `prediction_result`를 포함해 거부되는 Record.
14. 자정을 넘지만 같은 `operational_day_id`를 가진 중복 제출.
15. 서로 다른 Questionnaire/Scale Version을 가진 Legacy와 Candidate Record.

## Forbidden fixture content

- 실제 이름·이메일·전화번호
- 실제 작품·배역
- 실제 진단·치료 기록
- 실제 Body Map 또는 Comment
- 실제 Access Token 또는 Signed URL

