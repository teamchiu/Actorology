# Actorlogy Manifest Revision Proposal v1.3.0

- Document ID: `MANIFEST-REVISION-PROPOSAL`
- Version: `1.3.0`
- Status: `SUPERSEDED_BY_ACTIVE_MANIFEST_1.3.0`
- Active Manifest before proposal: `1.2.0`
- Active Manifest after activation: `1.3.0`
- Superseded by: `docs/actorlogy/spec-manifest.json`

> 이 문서는 승인 전 제안과 Exact Proposed Diff의 역사적 기록으로 보존한다.
> `HUMAN-APPROVAL-001`에 따라 실제 적용된 스키마와 분류는 Active Manifest 1.3.0을 따른다.

## 1. Revision objective

Product Direction과 Implementation Authority를 Manifest에서 분리한다.

- Owner-approved 제품방향은 기록한다.
- 기존 v1.2 implementation allowlist는 그대로 유지한다.
- Provisional/Research 문서는 자동 구현근거가 되지 않는다.
- 실제 배우 PCI, Prediction, Database Migration과 배포를 허가하지 않는다.

## 2. Proposed precedence

1. System/developer safety rules and repository `AGENTS.md`
2. Active implementation allowlist
3. Product Owner Decision records for product direction only
4. Authoritative Contract proposals after explicit human approval
5. Authoritative Provisional documents with separate Feature Authorization
6. Research Candidate documents
7. Legacy and Proposal Archive

Product Owner Decision은 제품방향에서 우선하지만 상위 안전규칙이나 implementation allowlist를 자동 변경하지 않는다.

## 3. Proposed document registry

### Product direction records

- `docs/actorlogy/OWNER-DECISION-001_PCI-and-Prediction-Product-Direction_v1.0.0.md`
- `docs/actorlogy/PCI-STAGED-AUTHORIZATION_v1.3.0.md`
- `docs/actorlogy/PREDICTION-RD-STAGED-AUTHORIZATION_v1.3.0.md`
- `docs/actorlogy/audit/V1.3-AUTHORITATIVE-BOUNDARY_v1.3.0.md`

All remain `implementation_authority = false`.

### Proposed contract registry

- Support Request independent Event
- Intervention/Outcome Workflow
- Legacy and Amendment rules
- Validation and Synthetic E2E requirements

Contract source documents require separate human approval before allowlisting.

### Research candidates

- `global_condition_anchor`
- Shooting Exposure expansion
- Body Registry/Scale changes
- `PCI-PROVISIONAL-EQUAL-v1.0`
- Prediction Predictor/Target/Data Contract
- Operational Day SSOT

## 4. Exact proposed diff

다음 Diff는 제안일 뿐이며 이번 작업에서 적용하지 않았다.

```diff
--- a/docs/actorlogy/spec-manifest.json
+++ b/docs/actorlogy/spec-manifest.json
@@
-  "manifest_version": "1.2.0",
-  "status": "ACTIVE_IMPLEMENTATION_BASELINE",
+  "manifest_id": "actorlogy-governance-1.3.0",
+  "manifest_version": "1.3.0",
+  "status": "PENDING_HUMAN_APPROVAL",
+  "active_implementation_baseline": "1.2.0",
+  "product_direction_version": "1.3.0",
+  "effective_date": null,
+  "precedence": [
+    "system_and_developer_rules",
+    "repository_AGENTS",
+    "active_implementation_allowlist",
+    "product_direction_documents",
+    "approved_contract_documents",
+    "authorized_provisional_documents",
+    "research_candidate_documents",
+    "legacy_archive"
+  ],
   "implementation_allowlist": [
     "docs/actorlogy/CODEX_HANDOFF.md",
     "docs/actorlogy/PRODUCT_BOUNDARY_v1.2.md",
     "docs/actorlogy/QUESTIONNAIRE_v1.2.md",
     "docs/actorlogy/RUNTIME_SHADOW_v1.2.md",
     "docs/actorlogy/REPORT_v1.2.md",
     "docs/actorlogy/PRIVACY_SECURITY_GATES_v1.2.md",
     "docs/actorlogy/SCIENCE_DECISION_REPORT_v1.2.md",
     "docs/actorlogy/VALIDATION_GATES_v1.2.md",
     "docs/actorlogy/MIGRATION_RULES_v1.2.md",
     "docs/actorlogy/legacy-supersession-register.csv"
   ],
+  "product_direction_documents": [
+    {
+      "path": "docs/actorlogy/OWNER-DECISION-001_PCI-and-Prediction-Product-Direction_v1.0.0.md",
+      "class": "AUTHORITATIVE_PRODUCT_DIRECTION",
+      "implementation_authority": false
+    },
+    {
+      "path": "docs/actorlogy/PCI-STAGED-AUTHORIZATION_v1.3.0.md",
+      "class": "AUTHORITATIVE_PRODUCT_DIRECTION",
+      "implementation_authority": false
+    },
+    {
+      "path": "docs/actorlogy/PREDICTION-RD-STAGED-AUTHORIZATION_v1.3.0.md",
+      "class": "AUTHORITATIVE_PRODUCT_DIRECTION",
+      "implementation_authority": false
+    }
+  ],
+  "authoritative_contract_proposals": [
+    "docs/actorlogy/audit/OWNER-DECISION-IMPLEMENTATION-MATRIX_v1.3.0.md"
+  ],
+  "provisional_documents": [
+    {
+      "path": "docs/actorlogy/proposals/v1.3.0/QUESTIONNAIRE-CODEBOOK-001_v1.3.0.json",
+      "class": "AUTHORITATIVE_PROVISIONAL",
+      "feature_authorization": "REQUIRED",
+      "real_data_authorized": false
+    },
+    {
+      "path": "docs/actorlogy/proposals/v1.3.0/DAILY-CHECK-CONTRACT-CANDIDATE_v1.3.0.schema.json",
+      "class": "AUTHORITATIVE_PROVISIONAL",
+      "feature_authorization": "REQUIRED",
+      "real_data_authorized": false
+    }
+  ],
+  "research_candidate_documents": [
+    "docs/actorlogy/proposals/v1.3.0/SHOOTING-EXPOSURE-001_v1.3.0.md",
+    "docs/actorlogy/proposals/v1.3.0/PREDICTION-DATA-CONTRACT-001_v1.3.0.md"
+  ],
+  "blocked_capabilities": [
+    "real_actor_pci",
+    "prediction_model_training",
+    "actor_facing_prediction",
+    "injury_probability",
+    "fit_to_shoot",
+    "actor_ranking",
+    "production_individual_score",
+    "database_migration",
+    "production_deployment"
+  ],
   "excluded_from_implementation": [
     "docs/archive/**",
     "**/*vFinal*",
     "**/*Frozen*",
     "**/*SUPERSEDED*",
     "**/supabase/**",
+    "docs/actorlogy/proposals/** unless separately feature-authorized",
     "legacy documents not present in implementation_allowlist"
   ]
```

## 5. File impact

| File | Proposed future action | Current task action |
| --- | --- | --- |
| `spec-manifest.json` | Apply approved registry/schema Diff | Unchanged |
| `AGENTS.md` | No automatic change | Unchanged |
| `CODEX_HANDOFF.md` | Add authority-axis explanation only after approval | Unchanged |
| v1.2 allowlisted documents | Preserve as active implementation baseline | Unchanged |
| Owner Decision | Register as product direction only | Preserved |
| PCI staged document | Register as non-implementation product direction | Created |
| Prediction staged document | Register as non-implementation research direction | Created |
| v1.3 Proposal Archive | Preserve; no delete or overwrite | Unchanged |

## 6. Human approval checklist

- Manifest schema approved
- Precedence semantics approved
- Document classes approved
- Hash strategy approved
- Duplicate Document ID validator approved
- File existence validator approved
- Product Direction vs implementation behavior tested
- Active 1.2 rollback confirmed
- AGENTS and Handoff impact separately approved

Human Approval 전에는 이 Diff를 적용하지 않는다.
