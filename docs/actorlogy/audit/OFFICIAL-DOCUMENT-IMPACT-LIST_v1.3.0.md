# Official Document Impact List v1.3.0

Status: `AUDIT_ONLY`

| Document | Impact | Action taken | Reason |
| --- | --- | --- | --- |
| `AGENTS.md` | Direct conflict | Not modified | PCI·Prediction 허용문구가 상위 규칙과 충돌 |
| `spec-manifest.json` | Direct conflict | Not modified | Candidate를 implementation authority로 승격할 수 없음 |
| `CODEX_HANDOFF.md` | Direct conflict | Not modified | Actor-facing PCI와 Prediction이 v1.2 목적과 충돌 |
| `PRODUCT_BOUNDARY_v1.2.md` | Direct conflict | Preserved | 진단·예측·composite 경계 유지 |
| `QUESTIONNAIRE_v1.2.md` | Copy/field conflict | Preserved | 새 문구·Scale 검증 미완료 |
| `RUNTIME_SHADOW_v1.2.md` | Runtime conflict | Preserved | PCI가 Shadow/Human Review를 우회 |
| `REPORT_v1.2.md` | Report conflict | Preserved | 변수별 추세 대신 composite 제안 |
| `PRIVACY_SECURITY_GATES_v1.2.md` | Data-use impact | Preserved | 예측 Dataset 법적·Privacy Gate 미충족 |
| `SCIENCE_DECISION_REPORT_v1.2.md` | Scientific conflict | Preserved | arbitrary composite 미검증 |
| `VALIDATION_GATES_v1.2.md` | Validation impact | Preserved | 실제 검증이 수행되지 않음 |
| `MIGRATION_RULES_v1.2.md` | Field migration impact | Preserved | 자동 rename/recalculation 금지 |
| `legacy-supersession-register.csv` | Supersession conflict | Preserved | composite deprecated 상태 유지 |

## Candidate artifacts created

후보 Questionnaire, Codebook, Schema, Traceability, Exposure, Intervention/Outcome, Validation,
Test, Migration, Synthetic Fixture와 PCI/Prediction 거부결정을 별도 경로에 생성했다.

## Required before any authoritative revision

1. 상위 관리규칙 변경의 명시적 승인
2. 제품경계 및 과학결정의 독립 검토
3. 실제 전문가 내용타당도
4. Actor Cognitive Interview
5. Privacy·법률 검토
6. Version governance와 승인자 정의
7. Manifest 스키마, Hash와 precedence 체계의 별도 설계

