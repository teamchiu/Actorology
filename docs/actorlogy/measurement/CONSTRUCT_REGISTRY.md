# Construct Registry

> Status: **Development Master Draft**. This registry records candidate contracts only. It does not establish actual validation, runtime migration, composite or prediction authority, production individual access, or Firebase record changes. Scale statuses remain explicit. Service processing and research use require separate authorization and consent. Legacy aliases do not authorize migration.

| ID | Canonical name | Korean name | Domain | Data role | Validation | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| SLP-DUR | Sleep Duration | 수면 시간 | SLEEP | SELF_REPORT_CANDIDATE | PILOT_CANDIDATE | REQUIRES_ACTORLOGY_VALIDATION |
| SLP-QLT | Sleep Quality | 수면의 질 | SLEEP | SELF_REPORT_CANDIDATE | COGNITIVE_TEST_REQUIRED | REQUIRES_ACTORLOGY_VALIDATION |
| FAT-CUR | Current Fatigue | 현재 피로 | FATIGUE | SELF_REPORT_CANDIDATE | COGNITIVE_TEST_REQUIRED | REQUIRES_ACTORLOGY_VALIDATION |
| PHY-DIS | Current Physical Discomfort | 현재 신체 불편감 | PHYSICAL_STATE | SELF_REPORT_CANDIDATE | COGNITIVE_TEST_REQUIRED | REQUIRES_ACTORLOGY_VALIDATION |
| PSY-BUR | Shooting-related Burden | 촬영 관련 부담 | PSYCHOSOCIAL_CONTEXT | SELF_REPORT_CANDIDATE | CONTENT_REVIEW_REQUIRED | REQUIRES_CONTENT_AND_COGNITIVE_VALIDATION |
| GLB-CON | Global Condition Anchor | 전반적 컨디션 앵커 | GLOBAL_SELF_REPORT | VALIDATION_ANCHOR | VALIDATION_ANCHOR | REQUIRES_VALIDATION |
| FUN-MOV | Movement Function Impact | 움직임 기능 영향 | FUNCTION | RESEARCH_EXTENSION | RESEARCH_EXTENSION | REQUIRES_VALIDATION |
| FUN-SHT | Shooting Activity Impact | 촬영 활동 영향 | FUNCTION | RESEARCH_EXTENSION | RESEARCH_EXTENSION | REQUIRES_VALIDATION |
| SUP-REQ | Independent Support Request | 독립 지원 요청 | SUPPORT | OPERATIONAL_EVENT | OPERATIONAL_ONLY | NOT_A_MEASUREMENT_SCORE |
| PEX-LOAD | Perceived Production Load | 인지된 촬영 부하 | PRODUCTION_EXPOSURE | RESEARCH_CANDIDATE | RESEARCH_EXTENSION | REQUIRES_VALIDATION |
| PEX | Production Exposure | 촬영 노출 | PRODUCTION_EXPOSURE | LONGITUDINAL_CONTEXT | RESEARCH_EXTENSION | REQUIRES_CONTRACT_VALIDATION |
| INT | Support Intervention Event | 지원 개입 이벤트 | SUPPORT_WORKFLOW | OPERATIONAL_EVENT | OPERATIONAL_ONLY | CONTRACT_REFERENCE_ONLY |
| OUT-IMM | Immediate Support Outcome | 즉시 지원 결과 | SUPPORT_WORKFLOW | OPERATIONAL_EVENT | OPERATIONAL_ONLY | CONTRACT_REFERENCE_ONLY |
| OUT-NXT | Next-check Outcome | 다음 확인 결과 | SUPPORT_WORKFLOW | OPERATIONAL_EVENT | OPERATIONAL_ONLY | CONTRACT_REFERENCE_ONLY |
| LNG-REG | Longitudinal Record Integrity | 장기 기록 무결성 | DATA_GOVERNANCE | GOVERNANCE_CONTROL | DRAFT | GOVERNANCE_REQUIREMENT |
| FEAS-TRUST | Feasibility and Trust | 실행 가능성과 신뢰 | VALIDATION | VALIDATION_DOMAIN | DRAFT | VALIDATION_REQUIRED |

All entries set `medicalDiagnosticUse=false`.
