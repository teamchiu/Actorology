# HUMAN-APPROVAL-018 v1.0.0

## Actorlogy Step 2F — Independent Emulator Write Re-Audit Authorization

**승인자:** 강민균
**역할:** TEAM CHIU 대표 / Actorlogy Product Owner
**승인일:** 2026-08-19 KST
**상태:** ACTIVE
**적용단계:** Step 2F Emulator Write Re-Audit
**선행조건:** EWAA-001 Correction Accepted

## 1. 목적

HUMAN-APPROVAL-017에 따라 수정된 EWAA-001 Endpoint Ordering Correction을
독립적으로 재감사한다.

이번 단계에서는 Runtime 기능을 수정하지 않는다.

감사 대상 구현 기준점:

- Step 2E baseline: a3676cc
- Step 2F original implementation: 331ac8d
- Step 2F EWAA-001 corrected implementation: f0b5329

핵심 검증 목표:

Legacy Validation 또는 Legacy Transaction이 실패한 경우
Canonical Candidate Record가 절대 존재하지 않아야 한다.

## 2. 필수 Ordering Invariant

정상 순서:

Authentication
→ Approval/Membership
→ Consent
→ Legacy Validation
→ Legacy Transaction Commit
→ Legacy Success
→ Canonical Emulator Guard
→ Canonical Candidate Sidecar
→ Existing Public Response

금지:

Canonical Candidate Commit
→ Legacy Validation

금지:

Canonical Candidate Commit
→ Legacy Transaction Result

## 3. 핵심 상태 Invariant

다음은 절대 성립해야 한다.

legacyAccepted == false
→ canonicalRecordCreated == false

금지 상태:

CANDIDATE_ONLY

허용 상태:

LEGACY_SUCCESS + CANONICAL_SUCCESS

LEGACY_SUCCESS + CANONICAL_FAILURE
→ Legacy success 유지
→ operator review evidence
→ destructive rollback 없음

## 4. 승인된 작업

- 별도 Re-Audit Branch 생성
- Runtime Source read-only inspection
- Hash pin
- Git diff audit
- Endpoint ordering static audit
- Auth/Functions/Firestore Emulator 재실행
- EWAA regression 재실행
- 추가 independent negative probes
- Idempotency regression
- Production escape audit
- Privacy logging audit
- Frozen source audit
- UI/Rules/Firebase isolation audit
- Full Unit/Lint/Build
- Manifest integrity audit
- Audit 문서 생성
- Audit-only Local Commit

## 5. 수정 허용 범위

- docs/actorlogy/emulator-write-reaudit/**
- artifacts/emulator-write-reaudit/**
- docs/actorlogy/spec-manifest.json
- AGENTS.override.md
- docs/actorlogy/CODEX_HANDOFF.md
- 본 HUMAN-APPROVAL-018

Re-Audit 전용 synthetic probe가 반드시 필요할 경우
scripts/emulator-write-reaudit-*.mjs만 신규 생성할 수 있다.

## 6. 절대 수정 금지

- functions/src/routes/me.ts
- functions/src/writePath/**
- 기존 Step 2F Emulator Test
- 기존 EWAA Test
- 기존 Scope Checker
- package.json
- Actor UI
- Staff UI
- firestore.rules
- storage.rules
- firebase.json
- .firebaserc
- AMR
- ACRDC
- AQD
- ARRA
- Shadow
- AWMD
- AWPIR
- Migration
- Backfill
- Production Data

## 7. 필수 Re-Audit Scenario

A. Canonical valid + Legacy invalid

Expected:
- HTTP = Legacy validation failure
- Legacy = 0
- Canonical = 0

B. Legacy transaction failure

Expected:
- Legacy commit success = false
- Canonical invocation = 0
- Canonical = 0

C. Legacy success + Canonical success

Expected:
- Legacy = 1
- Canonical logical record = 1
- Existing public response preserved

D. Legacy success + Canonical failure

Expected:
- Legacy = 1
- Canonical = 0
- HTTP/public legacy success preserved
- operator review evidence present
- destructive rollback absent

E. Gate OFF

Expected:
- Legacy behavior unchanged
- Canonical = 0

F. Concurrent invalid Legacy requests

Expected:
- Canonical = 0

G. Mutated Canonical payload with invalid Legacy request

Expected:
- Canonical = 0

## 8. Production Escape

다음을 재검증한다.

- FIRESTORE_EMULATOR_HOST 필수
- Functions emulator evidence 필수
- demo-* project 필수
- canonicalWriteEnabled server-side explicit local flag 필수
- productionCanonicalWriteEnabled=false
- non-demo project 거부
- production-like project 거부
- Client gate manipulation 거부

## 9. Idempotency

다음을 독립 재검증한다.

- same retry
- mutated retry
- different actor same key
- different project same key
- concurrent identical request
- concurrent mutated request

EWAA ordering 수정이 기존 5요소 Idempotency 의미를 변경하지 않았음을
확인한다.

## 10. Frozen Scope

다음은 반드시 변경이 없어야 한다.

- AMR
- ACRDC
- AQD
- ARRA
- Shadow
- AWMD
- AWPIR
- functions/src/writePath/**
- Actor UI
- Staff UI
- firestore.rules
- storage.rules
- firebase.json
- .firebaserc

허용 Runtime Correction은
HUMAN-APPROVAL-017에 의해 승인된 functions/src/routes/me.ts ordering 변경뿐이다.

## 11. 최종 승인 조건

다음이 모두 PASS해야 한다.

1. Endpoint ordering PASS
2. CANDIDATE_ONLY 0
3. Legacy invalid → Canonical 0
4. Legacy transaction failure → Canonical 0
5. Legacy success + Canonical success PASS
6. Legacy success + Canonical failure semantics PASS
7. Official Emulator suite 전체 PASS
8. EWAA suite 전체 PASS
9. Independent probes PASS
10. Idempotency PASS
11. Feature defaults OFF
12. Production escape blocked
13. Authority provenance PASS
14. Strict ACRDC PASS
15. Body Region blocked
16. Support deferred
17. Composite excluded
18. Privacy-safe logging
19. Non-destructive reconciliation
20. Frozen sources unchanged
21. Rules/UI/Firebase unchanged
22. npm test 0 FAIL
23. Lint PASS
24. Frontend Build PASS
25. Functions Build PASS
26. Manifest PASS
27. Production access 0
28. Migration/backfill/deploy/push 0

## 12. 판정

PASS인 경우에만:

STEP 2F EMULATOR WRITE RE-AUDIT PASS
STEP 2F FINAL ACCEPTED AND FROZEN

그 후에만:

ELIGIBLE FOR STEP 2G PRE-PRODUCTION HARDENING DESIGN REVIEW

다음은 계속 비활성:

PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
MIGRATION AUTHORIZATION = NOT ACTIVE
CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE

**승인자:** 강민균
**상태:** APPROVED