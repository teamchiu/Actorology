# Actorlogy v1.2 Gap Matrix — 2026-07-22

| ID | v1.2 요구 | 현재 | Gap | 우선순위 | 구현 결정 |
|---|---|---|---|---|---|
| Q-01 | 수면시간 분 단위·Missing 구분 | 회복감 1~5 | 전면 불일치 | P0 | `sleep_duration_min: number \| null` 신규 저장 |
| Q-02 | 수면의 질 1~5 | 직접 질문 없음 | 누락 | P0 | `sleep_quality` 신규 저장 |
| Q-03 | 피로 0~10 | 피로 1~5 | 척도 불일치 | P0 | Legacy 변환 없이 신규 0~10 |
| Q-04 | 신체 불편감 0~10 | 부위만 필수 선택 | 개념·척도 불일치 | P0 | `physical_discomfort` 신규 저장 |
| Q-05 | 부담·긴장 0~10 | 긴장 1~5 | 척도 불일치 | P0 | `burden_tension` 신규 저장; `stress`는 Legacy |
| Q-06 | 지원 요청 다중 선택 | 없음 | 누락 | P0 | `support_request` 신규 저장, `none` 상호배타 |
| Q-07 | 조건부 전일 체감 활동부담 | 촬영부담 1~5 | 의미 불일치 | P1 | 신규 Field; Legacy rename 금지 |
| B-01 | Conditional Body Flow | 단일 부위 선택 | 불완전 | P1 | versioned registry + SVG/Text 동등 입력 필요 |
| S-01 | 제출 전 Summary/수정 | 마지막 응답 즉시 제출 | 누락 | P0 | Summary 단계 추가 |
| V-01 | 질문·척도·Body·Runtime·표시정책 버전 | 없음 | 누락 | P0 | 신규 Record에 불변 version fields 저장 |
| R-01 | Composite 미사용 | readiness 등 계산 | 금지 충돌 | P0 | v1.2 신규 Record 계산 중단; Legacy 격리 |
| A-01 | Human Review 전 Actor 상태 비노출 | Actor에게 점수·상태 노출 | 금지 충돌 | P0 | Actor v1.2 화면은 원응답·제출상태만 표시 |
| ST-01 | Staff Shadow + Human Review | Legacy 자동 상태만 존재 | 불일치 | P0 | threshold audit 전 `unable_to_assess` |
| RP-01 | 변수별 Median/IQR/Workflow | 평균 readiness 중심 | 불일치 | P1 | v1.2 report 신규 구현 |
| O-01 | 원 제출일 보존 | 서버가 수신일로 저장 | 데이터 오류 | P0 | KST 허용범위·중복키 정책 별도 설계 |
| P-01 | 실제 배우 전 Privacy Gate | 증적 미완료 | 출시 차단 | P0 | Synthetic 전용 유지 |

## 단계별 실행

1. 계약·Feature Flag·버전 필드
2. Actor Questionnaire와 Actor-safe 결과
3. Conditional Body Flow
4. Staff Shadow와 Human Review
5. v1.2 Report
6. Offline 날짜·삭제·복구 Drill
7. Synthetic E2E 후 제한 Pilot 재판정
