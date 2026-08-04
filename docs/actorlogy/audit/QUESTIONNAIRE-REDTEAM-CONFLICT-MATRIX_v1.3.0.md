# Questionnaire Red-Team Conflict Matrix v1.3.0

Status: `AUDIT_ARTIFACT`

| ID | Current document | Current version | Current rule | Attached proposal | Scientific reason | Product reason | Actor UX impact | Operational impact | Privacy impact | Data impact | Migration rule | Replacement document | Priority | Open decision |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | AGENTS.md / Product Boundary | 1.2 | 종합 건강점수 금지 | 0–100 PCI 허용 | 임의 동일가중이 타당도를 만들지 않음 | 상위 관리규칙 직접 충돌 | 정밀한 건강·준비도 오해 | 점수순 Queue 유혹 | 고용·캐스팅 오용 위험 | 신규 composite 생성 | 계산·표시 금지, Legacy 보존 | PCI Disposition | P0 | 상위 경계 변경 여부 |
| C-02 | Science Decision | 1.2 | 종합점수 미사용 | Equal-weight composite | Construct 상쇄와 masking | 별도 Domain 우선 원칙 훼손 | 단일 불편감이 가려질 수 있음 | Staff 판단 왜곡 | 민감정보 2차 추론 | 네 Domain 파생값 | 원자료와 변수별 추세 유지 | PCI Disposition | P0 | 없음, 현재 거부 |
| C-03 | Product Boundary | 1.2 | 부상예측·촬영판정 금지 | 상태 저하·지원 필요 예측 로드맵 | Target/Label/외부검증 없음 | 금지기능의 단계적 재도입 | 미래상태 불안과 자기검열 | False alarm/누락 | 고용목적 전용 위험 | Prediction Label 생성 | 모델·Label 생성 금지 | Prediction Roadmap | P0 | 상위 경계 변경 여부 |
| C-04 | Questionnaire | 1.2 | readiness_feel 신규 Core 제거 | global_condition_anchor 추가 | 새 문구 타당도 미확인 | 제거된 Construct의 재도입 가능성 | 촬영 준비도 오해 가능 | PCI 정답값처럼 사용될 위험 | 민감한 전반 상태 추가수집 | 새 Field | 연구 전용, Daily Core 비포함 | Questionnaire Candidate | P1 | 독립 연구 필요성 |
| C-05 | Questionnaire | 1.2 | Required Core 5개 + 지원 요청 | 일부 Missing Daily 제출 | 결측 메커니즘 평가 필요 | 운영 Event와 Measurement 혼합 | 완료상태 혼란 | 불완전 Record 증가 | 데이터 최소화 이점도 있음 | partial record 상태 추가 | 지원 Event 독립 계약 우선 | API Candidate | P1 | Partial Daily 허용 여부 |
| C-06 | Questionnaire | 1.2 | `previous_day_perceived_load` | `previous_day_perceived_exertion` | 의미·Anchor 동등성 미확인 | 이름만 변경 금지 | 질문 의미 변화 | 과거/신규 비교 오류 | Context 확장 수집 | 신규 Field/Metadata | 소급변경 금지 | Exposure Candidate | P1 | Field 명칭과 Anchor |
| C-07 | Questionnaire | 1.2 | `body_map_entries`, 영향 Code | `body_region_entries`, 0–3 Scale | Scale 변환 타당도 없음 | Registry/Contract 불일치 | 과거와 표시 혼란 | Staff Rule 이중화 | Body Data 확대 | 새 Registry/Scale | 자동 Merge 금지 | Questionnaire Candidate | P1 | Registry와 최대 3개 |
| C-08 | Report | 1.2 | 변수별 7일 Median, 28일 Median/IQR | Actor PCI와 Driver 중심 | composite가 원자료 해석을 지배 | 기존 보고 원칙 충돌 | 낮은 점수 낙인 | Queue 점수 의존 | 개인점수 오용 | 파생점수 보존·노출 | 변수별 추세만 허용 | Traceability | P0 | 없음, 현재 거부 |
| C-09 | Runtime Shadow | 1.2 | Staff-only provisional signal | PCI를 Actor 첫 기록부터 표시 | 개인 기준 부재 | Human Review 전 자동상태 우회 | 과도한 확신 | Staff/Actor 의미 불일치 | 민감 프로파일링 | 첫 기록 파생값 | Actor 비노출 | PCI Disposition | P0 | 없음, 현재 거부 |
| C-10 | Privacy/Security Gates | 1.2 | Gate 전 Synthetic Data만 | 예측 Dataset 로드맵 | 연구 타당도 이전에 법적근거 없음 | 실제 Pilot 요건 미충족 | 동의 오해 | 철회·삭제 복잡성 | 재식별·목적외 이용 | 종단 Linkage | 실제 Dataset 금지 | Prediction Data Contract | P0 | 법률·PIA·연구승인 |

