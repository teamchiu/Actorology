# HUMAN-APPROVAL-017 v1.0.0

## Actorlogy Step 2F — EWAA-001 Endpoint Ordering Correction Authorization

**승인자:** 강민균
**역할:** TEAM CHIU 대표 / Actorlogy Product Owner
**승인일:** 2026-08-12 KST
**상태:** ACTIVE
**적용단계:** Step 2F Runtime Safety Correction
**선행조건:** Step 2F Emulator Write Acceptance Audit FAIL / EWAA-001

## 1. 승인 목적

Independent Emulator Write Acceptance Audit에서 확인된 EWAA-001을 수정한다.

현재 결함:

Canonical Candidate Coordinator가 Legacy Daily Check Validation 및
Legacy Write Commit보다 먼저 실행될 수 있다.

재현된 결과:

- Canonical payload valid
- Legacy answer invalid
- HTTP 400
- Canonical record created
- Legacy record not created

이는 Legacy Runtime이 유일한 Authority라는 Step 2F 원칙을 위반한다.

## 2. Product Owner 결정

Canonical Candidate는 다음 조건이 모두 충족된 이후에만 실행할 수 있다.

1. Authentication PASS
2. Approval/Membership PASS
3. Consent PASS
4. Legacy Validation PASS
5. Legacy Firestore Transaction PASS
6. Legacy record commit success

그 이후에만 Emulator-only Canonical Candidate sidecar를 실행한다.

공식 순서:

Authentication
→ Approval/Membership
→ Consent
→ Legacy Validation
→ Legacy Transaction Commit
→ Legacy Success
→ Canonical Emulator Guard
→ Canonical Candidate Sidecar
→ Existing Public Response

## 3. 중요한 Architecture 원칙

Canonical과 Legacy를 하나의 필수 atomic transaction으로 묶지 않는다.

이유:

Canonical Candidate는 아직 non-authoritative이며,
Canonical Candidate 실패가 정상 Legacy Write를 실패시키면 안 된다.

따라서 허용 상태:

LEGACY_SUCCESS + CANONICAL_SUCCESS

LEGACY_SUCCESS + CANONICAL_FAILURE
→ Legacy success 유지
→ operatorReviewRequired 또는 privacy-safe reconciliation evidence

금지 상태:

LEGACY_FAILURE + CANONICAL_SUCCESS

즉 CANDIDATE_ONLY 상태는 생성 불가능해야 한다.

## 4. 승인된 Runtime 변경

Runtime behavior 변경은 다음 하나에 한정한다.

- functions/src/routes/me.ts

허용 목적:

기존 Canonical Candidate invocation을
Legacy validation 및 successful legacy transaction 뒤로 이동한다.

Canonical implementation의 의미, validator, idempotency,
store 또는 security policy는 변경하지 않는다.

## 5. 승인된 Test 변경

허용:

- 기존 Step 2F Emulator Integration Test 파일
- EWAA-001 regression test
- 기존 endpoint-order audit/probe
- Step 2F ordering 관련 문서
- Manifest 및 승인문서

필수 Regression:

A.
Canonical valid + Legacy invalid
→ HTTP legacy validation failure
→ Legacy records = 0
→ Canonical records = 0

B.
Legacy transaction failure
→ Canonical records = 0

C.
Legacy success + Canonical success
→ Legacy = 1
→ Canonical logical record = 1

D.
Legacy success + Canonical candidate failure
→ Legacy = 1
→ Canonical = 0
→ 기존 Legacy public response 유지
→ operator review/audit evidence
→ destructive rollback 없음

E.
Feature Gate OFF
→ Legacy behavior unchanged
→ Canonical = 0

## 6. 수정 금지

- functions/src/writePath/** production behavior
- AMR
- ACRDC
- AQD
- ARRA
- Shadow
- AWMD
- AWPIR
- Actor UI
- Staff UI
- firestore.rules
- storage.rules
- Firebase configuration
- Production implementation_allowlist
- public endpoint response contract
- Legacy validation semantics
- Legacy transaction semantics
- Canonical validation semantics
- Canonical idempotency semantics
- Body Region policy
- Support policy
- Logging privacy policy
- App Check configuration

## 7. 권한 상태

다음은 계속 비활성 상태다.

PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
MIGRATION AUTHORIZATION = NOT ACTIVE
CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE

## 8. 완료조건

1. EWAA-001 재현 후 수정
2. Canonical invocation이 successful legacy commit 이후
3. Legacy validation failure → canonical record 0
4. Legacy transaction failure → canonical record 0
5. Legacy success → canonical candidate 실행 가능
6. Canonical failure가 Legacy success를 변경하지 않음
7. CANDIDATE_ONLY 상태 생성 불가능
8. Existing public response contract 유지
9. Existing security boundary 유지
10. Feature defaults OFF
11. Production escape guard 유지
12. 5-element idempotency 유지
13. Body Region 차단 유지
14. Support deferred 유지
15. Rules/UI/Firebase diff 0
16. Frozen sources diff 0
17. Emulator integration 전체 PASS
18. EWAA-001 regression PASS
19. npm test 0 FAIL
20. Lint PASS
21. Frontend Build PASS
22. Functions Build PASS
23. Manifest PASS
24. Production/Migration/Backfill/Deploy/Push 0

## 9. 승인 선언

나는 Actorlogy Product Owner로서 EWAA-001을 해결하기 위한
위 Endpoint Ordering Correction만 승인한다.

본 승인은 Production Write 또는 Canonical Primary 전환 승인이 아니다.

**승인자:** 강민균
**상태:** APPROVED