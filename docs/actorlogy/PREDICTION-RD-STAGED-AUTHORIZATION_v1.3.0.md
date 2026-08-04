# Actorlogy Prediction R&D Staged Authorization v1.3.0

- Document ID: `PREDICTION-RD-STAGED-AUTHORIZATION`
- Version: `1.3.0`
- Status: `AUTHORITATIVE_PRODUCT_DIRECTION_ACTIVE_FEATURE_NOT_AUTHORIZED`
- Owner Decision: `OWNER-DECISION-001 v1.0.0`
- Active implementation baseline: `1.2.0`
- Model development authorization: `NO`
- Real-data authorization: `NO`
- Effective date: `2026-07-24`
- Governance approval: `HUMAN-APPROVAL-001`

## 1. Product direction

제품 오너는 다음 장기 연구방향을 기록했다.

- 다음날 개인 상태 변화 가능성
- 다음날 피로 증가 가능성
- 동일 부위 불편감 반복 가능성
- TEAM CHIU 지원 필요 가능성
- 미완료 Follow-up 가능성
- 개인 기준범위 이탈 가능성

분류: `AUTHORITATIVE_PRODUCT_DIRECTION`

이는 Prediction Feature, 모델학습, Shadow 결과 또는 Actor-facing 결과의 승인이 아니다.

## 2. Permitted documentation scope

- Research Inventory
- Predictor Candidate 목록
- Target Candidate와 Time Horizon 질문
- Data Contract Candidate
- Missingness·Leakage·Calibration 검증 요구
- Model Card 요구사항
- Staff-only Shadow 단계의 안전설계
- Privacy Impact Assessment 계획
- Rollback과 Human Review 요구

분류: `RESEARCH_CANDIDATE`

## 3. Staged boundary

| Stage | Status | Allowed now |
| --- | --- | --- |
| Research Inventory | `DOCUMENTATION_ONLY` | 개념·Gap 기록 |
| Prediction Data Contract | `RESEARCH_CANDIDATE` | Schema 초안만 |
| Retrospective Analysis | `NOT AUTHORIZED` | 없음 |
| Model Training | `NOT AUTHORIZED` | 없음 |
| Staff-only Shadow Model | `NOT AUTHORIZED` | 없음 |
| Prospective Validation | `NOT AUTHORIZED` | 없음 |
| Actor-facing Use | `NOT AUTHORIZED` | 없음 |
| Production Use | `PROHIBITED` | 없음 |

## 4. Prohibited targets

- Injury Probability
- Disease Probability
- Medical Risk
- Fit-to-shoot
- Shooting Availability
- Performance Failure
- Casting or Employment Suitability
- Actor Ranking or Comparison

## 5. Required before reconsideration

- 상위 제품·안전규칙의 명시적 변경
- Target 사전정의와 Actionability
- 법적 근거와 Privacy Impact Assessment
- 승인된 실제 데이터 수집계획
- Dataset Lock과 보존·삭제·철회 영향
- Actor-level 및 temporal split
- Leakage·Missingness 분석
- Calibration, False Alarm과 Subgroup Harm 분석
- 후속 프로젝트 외부검증
- Model Card, Human Review, Monitoring과 Rollback

## 6. Data boundary

- 실제 배우 데이터에 Prediction Label을 생성하지 않는다.
- Candidate Predictor를 Analytics 또는 Session Replay로 수집하지 않는다.
- Comment·Body Map·민감 원문을 모델 Feature로 사용하지 않는다.
- Production에 개인 Predictor, Target 또는 결과를 제공하지 않는다.
- Research Candidate 문서는 implementation allowlist 근거가 아니다.
- v1.3 거버넌스 활성화는 위 문서화 범위만 공식화하며 Prediction Feature나 실제 데이터 사용을 승인하지 않는다.
