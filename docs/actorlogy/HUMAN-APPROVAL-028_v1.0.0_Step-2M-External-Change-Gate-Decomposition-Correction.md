# HUMAN-APPROVAL-028 v1.0.0

## Actorlogy Step 2M
## Firebase External Change Gate Decomposition Correction

**승인자:** 강민균
**역할:** TEAM CHIU 대표 / Actorlogy Product Owner
**승인일:** 2026-09-02 KST
**상태:** ACTIVE

## 1. 선행상태

Step 2M Review Package Integrity:
PASS

Step 2M External Change Readiness:
BLOCKED

Blocked review baseline:

14a1e5cb64e0c63b96214ddd14041920f5b82d7e

AFECR-001 / AFECR-0.1-DRAFT는
FINAL ACCEPTED/FROZEN 상태가 아니다.

## 2. 목적

현재 Step 2M의 blocker를 외부 변경 단계별로 다시 분류하여
선행조건의 순환을 제거한다.

보안 요구사항을 완화하는 것이 아니다.

각 blocker가 실제로 차단해야 하는 가장 이른 Gate를 정확히 지정한다.

## 3. External Change Gates

### GATE-A
PILOT_PROJECT_IDENTITY_AND_CREATION

목적:
전용 빈 Pilot Firebase/Google Cloud project identity 생성.

아직:
- Functions deploy 금지
- Hosting deploy 금지
- App Check activation 금지
- IAM binding 금지
- real data 금지

필수 선행조건:

- Product Owner exact Project ID decision
- Project naming approval
- organization/account/billing target confirmation
- project creation principal confirmation
- no Production data
- no existing Production project reuse

Gen2 runtime principal은 Project Number 생성 후 해소되므로
GATE-A blocker가 아니다.

### GATE-B
BASE_FIREBASE_RESOURCE_CONFIGURATION

대상:

- Web App registration
- Auth baseline
- Firestore location/database baseline
- Hosting target baseline
- Functions environment identity

필수:

- GATE-A PASS
- actual Project ID/number captured
- region/location decision approved

### GATE-C
APP_CHECK_AND_IAM_CONFIGURATION

대상:

- Web App App Check registration
- provider configuration
- actual Gen2 principal resolution
- roles/firebaseappcheck.tokenVerifier binding

필수:

- GATE-B PASS
- actual Gen2 service account confirmed
- exact least-privilege IAM principal/role confirmed

### GATE-D
SYNTHETIC_HOSTED_DEPLOYMENT

대상:

Synthetic-only Hosting/Functions deployment.

필수:

- GATE-C PASS
- dependency security gate disposition complete
- no reachable unaccepted High/Critical
- Legacy business-idempotency blocker disposition sufficient
  for HOSTED retry tests
- rollback procedure ready

Production Pilot deployment가 아니다.

### GATE-E
HOSTED_APP_CHECK_E2E

대상:

HOSTED-01 through HOSTED-07.

필수:

- GATE-D PASS

All 7 required.

Wrong-project/wrong-app acceptance:
FAIL / STOP.

### GATE-F
PILOT_DATA_AND_OPERATION_READINESS

필수:

- authoritative project endedAt contract implemented and accepted
- retention disposition accepted
- security monitoring/runbook accepted
- reconciliation ownership accepted
- Legacy business idempotency implemented/accepted
- dependency security acceptance/remediation completed
- Hosted E2E PASS
- external environment acceptance audit PASS

이 Gate 전에는 실제 배우/작품 Pilot 데이터 금지.

### GATE-G
PRODUCTION_PILOT_AUTHORIZATION

별도 Product Owner authorization 필수.

GATE-F PASS가 자동 Pilot 승인이 아니다.

## 4. Blocker Reclassification

### Pilot Project Identity

Blocks:
GATE-A and later

Status:
PRODUCT_OWNER_CONFIGURATION_REQUIRED

### Gen2 Service Account Principal

Does NOT block:
GATE-A

Blocks:
GATE-C and later

Resolution:
after actual Project Number/resource identity exists.

### endedAt Authority

Does NOT block:
GATE-A
GATE-B
GATE-C
Synthetic-only infrastructure work

Blocks:
GATE-F and GATE-G

No real Pilot data until resolved.

### Legacy Business Idempotency

Product Owner decision:

EXPLICIT_LEGACY_BUSINESS_IDEMPOTENCY_REQUIRED_BEFORE_PILOT

It must be implemented and independently accepted before GATE-F.

Whether it must precede GATE-D/E shall be determined from
HOSTED-06 retry semantics.

Do not weaken retry integrity merely to execute Hosted E2E.

### Dependency High Advisories

Do NOT block empty Pilot Project creation.

Blocks:
GATE-D if any relevant High/Critical lacks either:
- remediation, or
- explicit evidence-based security acceptance.

Reachability must be advisory-specific.

### Security Monitoring / Runbook

Does NOT block:
GATE-A basic project creation.

Must be completed before:
GATE-F actual Pilot operation.

## 5. Project Identity Rule

No Project ID shall be invented by Codex.

Required:

PRODUCT_OWNER_EXACT_PROJECT_ID_INPUT

Availability may remain:
UNVERIFIED

until an authorized external operation can establish it.

If creation reports ID conflict:

STOP
NO_ALTERNATE_ID_AUTOMATICALLY_SELECTED

Product Owner chooses replacement.

## 6. endedAt Product Contract Workstream

Because repository evidence found no authoritative endedAt contract,
a separate local design/implementation workstream is required.

It must eventually define:

- exact Firestore path
- exact field
- Firestore type
- null semantics
- timezone semantics
- writer authority
- project close operation
- reopen behavior
- correction authority
- audit evidence
- retention clock restart/recalculation

No value may be inferred from last check-in or current date.

## 7. Legacy Idempotency Workstream

Before Pilot:

explicit Legacy business-idempotency design
→ implementation authorization review
→ implementation
→ independent acceptance audit

Required concerns:

- network timeout ambiguity
- offline retry
- simultaneous submission
- actor/project/day scope
- payload equivalence
- mutated retry conflict
- Legacy/Canonical interaction

Do not simply copy the Canonical key without design review.

## 8. Dependency Security Workstream

All current High advisories require one of:

REMEDIATE
or
EXPLICIT_SECURITY_ACCEPTANCE

before GATE-D synthetic public deployment.

Security acceptance must contain:

- advisory ID
- affected version
- dependency path
- actual deployed reachability evidence
- exploit prerequisite
- compensating controls
- expiry/re-review condition
- Product Owner acceptance

No blanket acceptance of "12 High advisories" as a group.

## 9. Authority Status

This approval DOES NOT authorize:

- Firebase project creation
- cloud reads/writes
- Firebase configuration
- IAM binding
- deployment
- Hosted E2E
- Runtime changes
- dependency upgrades
- Production data
- Pilot activation

All external authority remains false.

## 10. Allowed Corrections

Only Step 2M review/governance package may change:

- shared/firebase-pilot-external-change-review/**
- docs/actorlogy/firebase-pilot-external-change-review/**
- artifacts/firebase-pilot-external-change-review/**
- scripts/firebase-pilot-external-review-*.mjs
- docs/actorlogy/spec-manifest.json
- AGENTS.override.md
- docs/actorlogy/CODEX_HANDOFF.md
- HUMAN-APPROVAL-028

No Runtime/Rules/UI/Firebase config/dependency changes.

## 11. Required Result

Step 2M must no longer use one undifferentiated
EXTERNAL_CHANGE_READY boolean.

It must report eligibility separately:

GATE_A_ELIGIBLE
GATE_B_ELIGIBLE
GATE_C_ELIGIBLE
GATE_D_ELIGIBLE
GATE_E_ELIGIBLE
GATE_F_ELIGIBLE
GATE_G_ELIGIBLE

Expected current state before Product Owner supplies Project ID:

GATE_A_ELIGIBLE = false
GATE_B_ELIGIBLE = false
GATE_C_ELIGIBLE = false
GATE_D_ELIGIBLE = false
GATE_E_ELIGIBLE = false
GATE_F_ELIGIBLE = false
GATE_G_ELIGIBLE = false

But each false must have its correct causal blocker.

## 12. Final Gate

If decomposition and validation PASS:

STEP 2M EXTERNAL CHANGE GATE DECOMPOSITION CORRECTION PASS

STEP 2M REVIEW PACKAGE
= ACCEPTED AS BLOCKED BASELINE

Not:

STEP 2M EXTERNAL CHANGE AUTHORIZATION REVIEW PASS

Next eligibility:

ELIGIBLE FOR GATE-A PRODUCT OWNER CONFIGURATION AND
PROJECT-CREATION AUTHORIZATION REVIEW

Still:

FIREBASE EXTERNAL CHANGE AUTHORIZATION = NOT ACTIVE
IAM CHANGE AUTHORIZATION = NOT ACTIVE
HOSTED APP CHECK E2E AUTHORIZATION = NOT ACTIVE
PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
DEPLOYMENT AUTHORIZATION = NOT ACTIVE

**승인자:** 강민균
**상태:** APPROVED