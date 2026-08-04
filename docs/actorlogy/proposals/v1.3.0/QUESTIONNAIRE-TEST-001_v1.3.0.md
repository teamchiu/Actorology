# QUESTIONNAIRE-TEST-001 v1.3.0 Candidate

Status: `SPECIFICATION_ONLY`

## Scenario 1 — 수면시간 Missing과 지원 Event

Given 배우가 수면시간을 기억하지 못했다.  
When 독립 지원 요청을 제출한다.  
Then 지원 Event는 Daily Measurement 계산과 무관하게 전달되고 Missing은 0으로 저장되지 않는다.

## Scenario 2 — Required Domain Missing

Given `fatigue`가 Missing이다.  
When Staff Shadow가 입력을 검증한다.  
Then `unable_to_assess`를 반환하고 정상값·이전값·개인 Median으로 대체하지 않는다.

## Scenario 3 — Global Condition Anchor

Given 연구 전용 Anchor 값이 존재한다.  
When Daily Record와 Report를 생성한다.  
Then Anchor를 composite 계산에 사용하지 않고 일반 Actor 화면에 자동 노출하지 않는다.

## Scenario 4 — 수면시간

Given `sleep_duration_min`이 매우 짧다.  
When 결과를 생성한다.  
Then 다른 Domain과 합산하지 않고 원자료와 개인 내 추세로만 표현한다.

## Scenario 5 — 지원 요청 우선

Given 모든 Daily Domain이 낮은 운영우선 신호이고 배우가 촬영 전 확인을 요청했다.  
When Staff Queue를 생성한다.  
Then 직접 요청을 별도 최상단 Event로 표시한다.

## Scenario 6 — 신체 불편감 Branch

Given `physical_discomfort = 4`.  
When 다음 질문으로 이동한다.  
Then Body Region과 영향 질문을 표시한다.

## Scenario 7 — Body Check 직접요청

Given `physical_discomfort = 0`이고 `body_check`를 요청했다.  
When Skip Logic을 평가한다.  
Then Body Region 질문을 표시한다.

## Scenario 8 — 비촬영일

Given 전날이 승인된 Eligible Work Day가 아니다.  
When Daily Check를 연다.  
Then 전일 체감부담 질문을 표시하지 않는다.

## Scenario 9 — Overnight Shoot

Given 촬영이 자정을 넘었다.  
When 제출 중복을 검사한다.  
Then 승인된 `operational_day_id` 계약을 사용하고 단순 Device 날짜에 의존하지 않는다.

## Scenario 10 — 초기 기록

Given 유효기록이 4개다.  
When Actor Report를 본다.  
Then 개별 원자료와 유효기록 수만 표시하고 composite·평소 대비·예측을 표시하지 않는다.

## Scenario 11 — 7개 기록

Given 유효기록이 7개 이상이다.  
When Actor Report를 본다.  
Then 변수별 최근 7일 Median과 유효기록 수를 표시한다.

## Scenario 12 — 28개 기록

Given 유효기록이 28개 이상이다.  
When Actor Report를 본다.  
Then 변수별 최근 28일 개인 Median과 IQR을 표시한다.

## Scenario 13 — Client composite 조작

Given Client가 `personal_condition_index`를 전송한다.  
When 서버가 v1.2/v1.3 후보 Daily 제출을 처리한다.  
Then 해당 값을 신뢰하거나 공식 결과로 저장하지 않는다.

## Scenario 14 — Composite masking 방지

Given Legacy composite가 높고 `movement_impact`가 높다.  
When Staff 화면을 표시한다.  
Then Legacy composite와 무관하게 원 신호를 숨기지 않는다.

## Scenario 15 — Production 접근

Given Production 역할 사용자가 개인 Report를 요청한다.  
When 권한을 검증한다.  
Then 개인응답, Body Map, Comment, Priority와 composite를 반환하지 않는다.

## Scenario 16 — Actor 간 접근

Given 배우 A가 배우 B의 Check ID를 요청한다.  
When 권한을 검증한다.  
Then 존재 여부를 과도하게 노출하지 않고 접근을 거부한다.

## Scenario 17 — Project 격리

Given Staff 임시배정이 종료됐다.  
When 이전 Project를 조회한다.  
Then 접근을 거부하고 Audit Log를 남긴다.

## Scenario 18 — Offline Draft 격리

Given 배우 A의 Draft가 Device에 남아 있다.  
When 배우 B가 로그인한다.  
Then 배우 A의 Draft를 표시하거나 전송하지 않는다.

## Scenario 19 — Legacy 보존

Given 기존 readiness/recovery Record가 존재한다.  
When 신규 Questionnaire 후보를 시험한다.  
Then 기존값을 삭제·개명·재계산하지 않는다.

## Scenario 20 — Prediction 금지

Given Payload에 Prediction 결과가 존재한다.  
When Actor 또는 Staff 화면을 연다.  
Then 결과를 표시하지 않고 비허용 필드 검증오류를 기록한다.

## Scenario 21 — Model Version

Given Prediction Model Version이 있거나 없다.  
When 제품 Contract를 검증한다.  
Then Prediction Feature가 비허용이므로 모두 거부한다.

## Scenario 22 — Rollback

Given 후보 Feature Flag를 비활성화한다.  
When v1.2로 Rollback한다.  
Then 기존 Submitted Record와 Candidate Test Record를 삭제하지 않고 논리적으로 격리한다.

