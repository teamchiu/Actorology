# PERSONAL-CONDITION-INDEX-001 v1.3.0 Red-Team Disposition

Status: `REJECTED_NOT_AUTHORIZED`

## Proposal reviewed

첨부안은 수면의 질, 피로, 신체 불편감, 부담·긴장을 0–100으로 정규화하고 동일가중 평균을 내는
`PCI-PROVISIONAL-EQUAL-v1.0`을 제안했다.

## Decision

Actorlogy 공식 기능과 Actor-facing 결과로 채택하지 않는다.

## Reasons

1. 현행 상위 규칙은 배우 종합 건강점수를 금지한다.
2. v1.2 과학결정은 각 항목의 근거가 임의 가중 composite를 자동 검증하지 않는다고 명시한다.
3. 동일가중 평균은 서로 다른 Construct의 상쇄를 허용한다.
4. 높은 신체 불편감이 다른 양호 응답에 의해 가려질 수 있다.
5. 0–100 형식과 “컨디션” 명칭은 설명문이 있어도 촬영 준비도·건강도·정상범위로 오해될 위험이 있다.
6. Actor-facing 첫 기록 점수는 개인 기준이 없는데도 정밀한 측정처럼 보일 수 있다.
7. 외부 전문가 승인, Cognitive Interview, Measurement Evaluation과 법률·Privacy 검토가 수행되지 않았다.

## Allowed analysis

- 네 Domain 원자료를 각각 표시
- 최근 7일 Median과 유효기록 수
- 최근 28일 개인 Median과 IQR
- 단일 Domain 변화와 반복 Body Region
- 배우 직접 지원 요청 상태
- Staff 확인·지원·Outcome·Follow-up Timeline

## Research gate

향후 composite 연구를 재논의하려면 상위 제품경계의 명시적 개정, 사전등록된 Construct 정의,
가중치 근거, 상쇄 위험 분석, Calibration이 아닌 Measurement Validation, Actor 이해도 검증,
Privacy Impact Assessment와 독립 전문가 검토가 필요하다. 이 조건을 적는 것은 구현 허가가 아니다.

## Required UI behavior

`personal_condition_index`가 Payload 또는 Legacy Record에 존재하더라도 v1.3 후보 Actor 화면은 표시하지 않는다.
Legacy 값을 삭제하거나 새로운 의미로 재해석하지 않는다.

