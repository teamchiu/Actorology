# Actorlogy v1.3 Candidate Reclassification

- Document ID: `CANDIDATE-RECLASSIFICATION`
- Version: `1.3.0`
- Status: `ACTIVE_GOVERNANCE_DISPOSITION`
- Source package: `docs/actorlogy/proposals/v1.3.0/`
- Active Manifest: `1.3.0`

분류는 `HUMAN-APPROVAL-001`에 따라 활성화된 문서 거버넌스 disposition이다.
`AUTHORITATIVE_PRODUCT_DIRECTION`, `AUTHORITATIVE_PROVISIONAL`과 `RESEARCH_CANDIDATE` 표시는
implementation allowlist 포함을 의미하지 않는다.

| Candidate | Proposed classification | Scope and reason |
| --- | --- | --- |
| `README.md` | `LEGACY` | 최초 후보 패키지 상태 기록 |
| `candidate-manifest.json` | `LEGACY` | 후보 Archive 무결성 Manifest |
| `QUESTIONNAIRE-001_v1.3.0_Red-Team-Candidate.md` | `RESEARCH_CANDIDATE` | 문구·Scale·Code의 전문가/배우 검증 필요 |
| `QUESTIONNAIRE-CODEBOOK-001_v1.3.0.json` | `AUTHORITATIVE_PROVISIONAL` | Synthetic Contract 후보; 실제 앱·DB 권한 없음 |
| `QUESTIONNAIRE-TRACEABILITY-001_v1.3.0.md` | `AUTHORITATIVE_PROVISIONAL` | Synthetic 요구 추적 검증 전용 |
| `PERSONAL-CONDITION-INDEX-001_v1.3.0.md` | `LEGACY` | 전면 거부 판정은 Owner Decision 이후 정책기록으로 대체; 거부 사유는 Risk 기록으로 보존 |
| `MEASUREMENT-ARCHITECTURE-001_v1.3.0.md` | `AUTHORITATIVE_PRODUCT_DIRECTION` | 원자료·운영 Event·연구·Workflow 분리 방향 |
| `SHOOTING-EXPOSURE-001_v1.3.0.md` | `RESEARCH_CANDIDATE` | Operational Day·Context Source·Privacy 미확정 |
| `INTERVENTION-OUTCOME-001_v1.3.0.md` | `SUPERSEDED` | 활성 계약은 `INTERVENTION-OUTCOME-CONTRACT_v1.3.0.md` |
| `PREDICTION-DATA-CONTRACT-001_v1.3.0.md` | `RESEARCH_CANDIDATE` | Target·Label·Privacy·Dataset 미승인 |
| `PREDICTION-ROADMAP-001_v1.3.0.md` | `LEGACY` | 전면 거부 문서는 새로운 staged authorization으로 대체 |
| `QUESTIONNAIRE-VALIDATION-001_v1.3.0.md` | `AUTHORITATIVE_PROVISIONAL` | Validation 계획이며 Gate 완료 증적 아님 |
| `QUESTIONNAIRE-TEST-001_v1.3.0.md` | `AUTHORITATIVE_PROVISIONAL` | Synthetic Given–When–Then 명세 |
| `QUESTIONNAIRE-MIGRATION-001_v1.3.0.md` | `AUTHORITATIVE_PROVISIONAL` | Migration 계획이며 실행 권한 없음 |
| `QUESTIONNAIRE-CHANGELOG-001_v1.3.0.md` | `LEGACY` | 후보 단계 변경이력 |
| `QUESTIONNAIRE-SUPERSESSION-REGISTER_v1.3.0.csv` | `LEGACY` | 이전 후보 disposition 기록 |
| `DAILY-CHECK-CONTRACT-CANDIDATE_v1.3.0.schema.json` | `AUTHORITATIVE_PROVISIONAL` | Synthetic validation 전용 Schema |
| `API-CONTRACT-CANDIDATES_v1.3.0.md` | `AUTHORITATIVE_PROVISIONAL` | TypeScript/OpenAPI Candidate; 구현권한 없음 |
| `SYNTHETIC-FIXTURE-SPEC_v1.3.0.md` | `AUTHORITATIVE_PROVISIONAL` | Synthetic E2E Fixture 명세 |
| `MANIFEST-CHANGE-PROPOSAL_v1.3.0.md` | `LEGACY` | 새 Revision Proposal로 대체 |

## PCI split disposition

- PCI 정의·비의미·Driver·Trend·Data Sufficiency·비교금지·Production 비공개:
  `AUTHORITATIVE_PRODUCT_DIRECTION`
- 서버 단일 계산 원칙: `AUTHORITATIVE_PRODUCT_DIRECTION`, 구현 Contract는 미승인
- `PCI-PROVISIONAL-EQUAL-v1.0`: `RESEARCH_CANDIDATE`
- 실제 배우 계산·표시: `REJECTED_FOR_CURRENT_STAGE`

## Prediction split disposition

- Research Inventory와 단계 구분: `AUTHORITATIVE_PRODUCT_DIRECTION`
- Predictor/Target/Data Contract: `RESEARCH_CANDIDATE`
- Retrospective Analysis, Staff Shadow Model, Model Training: `REJECTED_FOR_CURRENT_STAGE`
- Actor-facing·Production Prediction, Injury Probability, Fit-to-shoot: `REJECTED`
