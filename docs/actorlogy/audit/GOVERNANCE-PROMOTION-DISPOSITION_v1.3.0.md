# Actorlogy v1.3 Governance Promotion Disposition

- Review date: `2026-07-23`
- Requested authoritative version: `1.3.0`
- Decision: `NOT_PROMOTED`
- Active authoritative version after review: `1.2.0`
- App/Firebase/Database change: `none`
- Real actor data accessed: `none`

## Authority decision

제품 오너 요청은 PCI와 Prediction을 공식화하도록 요구하지만, 현재 적용 중인 상위 작업규칙은
배우 종합 건강점수와 부상예측 기능을 금지한다. 이 요청만으로 상위 규칙을 반대로 수정하거나
후보문서를 implementation allowlist로 승격할 수 없다.

`REDTEAM-PATCH-002_PCI-Prediction-Governance_v1.3.0.md`는 생성하지 않았다. 해당 문서가 요청된
형태로 생성되면 PCI·Actor-facing composite·Prediction Roadmap을 권위적으로 허용하는 Overlay가 되어
상위 규칙을 우회하기 때문이다.

## Candidate disposition

| Candidate document | Disposition | Reason | Safe destination |
| --- | --- | --- | --- |
| `README.md` | `KEEP AS RESEARCH CANDIDATE` | 패키지 비권위 상태를 정확히 명시 | Proposal archive |
| `candidate-manifest.json` | `KEEP AS RESEARCH CANDIDATE` | 파일 무결성 관리에 유용하나 Active Manifest 아님 | Proposal archive |
| `QUESTIONNAIRE-001_v1.3.0_Red-Team-Candidate.md` | `KEEP AS RESEARCH CANDIDATE` | 문구·Scale·지원 Code가 미검증 | Cognitive Interview input |
| `QUESTIONNAIRE-CODEBOOK-001_v1.3.0.json` | `KEEP AS RESEARCH CANDIDATE` | Machine-readable 구조는 유용하나 공식 Scale 아님 | Synthetic contract |
| `QUESTIONNAIRE-TRACEABILITY-001_v1.3.0.md` | `MERGE INTO EXISTING DOCUMENT` | v1.2 Traceability gap 보완 가능 | 차기 승인된 Validation/Audit |
| `PERSONAL-CONDITION-INDEX-001_v1.3.0.md` | `REJECTED` | PCI 공식화가 상위 composite 금지와 충돌 | 없음; 거부결정 보존 |
| `MEASUREMENT-ARCHITECTURE-001_v1.3.0.md` | `MERGE INTO EXISTING DOCUMENT` | 원자료·지원·Workflow 분리는 v1.2와 호환 | Product Boundary/Report 차기 개정 |
| `SHOOTING-EXPOSURE-001_v1.3.0.md` | `KEEP AS RESEARCH CANDIDATE` | Operational Day·Context 출처·Privacy 미확정 | Research protocol |
| `INTERVENTION-OUTCOME-001_v1.3.0.md` | `MERGE INTO EXISTING DOCUMENT` | Staff 확인·지원·Outcome·Follow-up은 v1.2 허용범위 | Runtime/Report 차기 개정 |
| `PREDICTION-DATA-CONTRACT-001_v1.3.0.md` | `KEEP AS RESEARCH CANDIDATE` | 금지 Target과 readiness gap을 기록하는 인벤토리로만 유효 | Non-implementation research archive |
| `PREDICTION-ROADMAP-001_v1.3.0.md` | `REJECTED` | Prediction을 공식 제품 R&D Roadmap으로 승인할 수 없음 | Descriptive validation만 유지 |
| `QUESTIONNAIRE-VALIDATION-001_v1.3.0.md` | `MERGE INTO EXISTING DOCUMENT` | 전문가·인지면담·Synthetic Gate가 v1.2와 호환 | `VALIDATION_GATES_v1.2.md` 차기 승인 개정 |
| `QUESTIONNAIRE-TEST-001_v1.3.0.md` | `KEEP AS RESEARCH CANDIDATE` | 일부 시나리오는 유용하나 Candidate Field가 미승인 | Synthetic test planning |
| `QUESTIONNAIRE-MIGRATION-001_v1.3.0.md` | `MERGE INTO EXISTING DOCUMENT` | Legacy·Submitted Record·Rollback 원칙 호환 | `MIGRATION_RULES_v1.2.md` 차기 승인 개정 |
| `QUESTIONNAIRE-CHANGELOG-001_v1.3.0.md` | `KEEP AS RESEARCH CANDIDATE` | Candidate history 보존용 | Proposal archive |
| `QUESTIONNAIRE-SUPERSESSION-REGISTER_v1.3.0.csv` | `KEEP AS RESEARCH CANDIDATE` | PCI·Prediction 거부 상태를 기록 | Proposal archive |
| `DAILY-CHECK-CONTRACT-CANDIDATE_v1.3.0.schema.json` | `KEEP AS RESEARCH CANDIDATE` | JSON Schema는 유효하나 공식 API/DB 계약 아님 | Synthetic contract |
| `API-CONTRACT-CANDIDATES_v1.3.0.md` | `KEEP AS RESEARCH CANDIDATE` | TypeScript/OpenAPI 후보이며 구현 승인 없음 | Synthetic contract |
| `SYNTHETIC-FIXTURE-SPEC_v1.3.0.md` | `PROMOTE WITH REVISION` | 실제 데이터 없이 보안·경계 검증에 유용 | v1.2 Synthetic E2E 계획에 PCI/Prediction fixture 제외 후 병합 |
| `MANIFEST-CHANGE-PROPOSAL_v1.3.0.md` | `REJECTED` | Candidate Allowlist 승격 조건 미충족 | Active Manifest 1.2 유지 |

## Requested policy disposition

| Policy | Decision |
| --- | --- |
| PCI 공식 제품기능 | `REJECTED` |
| Actor-facing PCI | `REJECTED` |
| PCI와 자동상태 분리 주장 | `INSUFFICIENT_TO_OVERRIDE_COMPOSITE_PROHIBITION` |
| Core Measurement 5개 | `ALREADY_AUTHORITATIVE_IN_V1.2` |
| Support Request 독립 Event | `MERGE CANDIDATE` |
| Global Condition Anchor | `RESEARCH CANDIDATE` |
| Shooting Exposure 확장 | `RESEARCH CANDIDATE` |
| Intervention/Outcome | `ALREADY_IN_SCOPE; CONTRACT MERGE CANDIDATE` |
| Prediction R&D Roadmap | `REJECTED` |
| Injury Probability | `PROHIBITED` |
| Fit-to-shoot | `PROHIBITED` |
| Actor Ranking | `PROHIBITED` |
| Production Individual Score | `PROHIBITED` |

## Preserved governance

- `AGENTS.md`: unchanged
- `docs/actorlogy/spec-manifest.json`: unchanged
- `docs/actorlogy/CODEX_HANDOFF.md`: unchanged
- v1.2 allowlisted documents: unchanged
- v1.3 Proposal archive: unchanged

