# HUMAN-APPROVAL-014 v1.0.0

## Actorlogy Step 2F — Emulator-Only Canonical Write Implementation Authorization

**승인자:** 강민균
**역할:** TEAM CHIU 대표 / Actorlogy Product Owner
**승인일:** 2026-08-12 KST
**상태:** ACTIVE
**적용단계:** Step 2F — Emulator-Only Canonical Write Implementation
**선행조건:** Step 2E Implementation Authorization Review Accepted and Frozen

## 1. 승인 목적

AWPIR-0.1-DRAFT와 AWMD-0.1-DRAFT를 기반으로
Canonical Write Path의 최초 구현 후보를 Local Firebase Emulator 안에서만
구현하고 검증한다.

이번 승인은 Production Write 승인이 아니다.

기존 Legacy Daily Check Write는 계속 유일한 Runtime Authority다.

## 2. 구현 모델

첫 구현은 다음 구조를 따른다.

Existing Daily Check Endpoint
→ Existing Authentication / Approval / Membership / Consent
→ Canonical Feature Gate
→ Canonical Authority Gate
→ ACRDC Validation
→ Canonical Idempotency Gate
→ Emulator-only Canonical Coordinator
→ Emulator-only Canonical Store

Legacy existing write:

UNCHANGED AND AUTHORITATIVE

Canonical candidate write:

EMULATOR ONLY
DEFAULT OFF
NON-AUTHORITATIVE

## 3. 승인된 구현범위

AWPIR의 다음 문서를 구현 범위의 권위 근거로 사용한다.

- IMPLEMENTATION_FILE_MATRIX.md
- IMPLEMENTATION_ALLOWLIST_CANDIDATE.md
- FUNCTIONS_SCOPE.md
- FEATURE_GATE_DESIGN.md
- FIRESTORE_CANDIDATE_DESIGN.md
- SECURITY_BOUNDARY_INVENTORY.md
- IDEMPOTENCY_GAP_ANALYSIS.md
- EMULATOR_TEST_PLAN.md
- ROLLBACK_RECONCILIATION_PLAN.md
- BODY_REGION_IMPLEMENTATION_GATE.md
- SUPPORT_IMPLEMENTATION_DECISION.md
- THREAT_REVIEW.md

위 문서에서

ALLOW_IMPLEMENTATION_CANDIDATE
또는
NEW_FILE_CANDIDATE

로 분류된 정확한 파일과 Symbol만 구현할 수 있다.

## 4. 승인된 신규 모듈

Review Candidate 범위와 일치하는 경우 다음 logical module을 신규 생성할 수 있다.

- server-only feature gate
- canonical authority gate
- canonical request validation adapter
- canonical idempotency service
- emulator-only canonical write coordinator
- privacy-safe canonical audit event helper
- operator-reviewed reconciliation type/helper
- emulator-only integration test helper

권장 namespace:

functions/src/writePath/**

단, 실제 Repository의 AWPIR Candidate 경로가 다르면 AWPIR의 정확한 경로를 우선한다.

## 5. 기존 Endpoint 변경 승인

기존 Daily Check Endpoint는 AWPIR에서 지정한 정확한 candidate file/symbol에
한해 최소 gated extension을 허용한다.

허용 목적:

- Legacy write 완료 후
- Emulator 조건 확인
- Canonical feature flag 확인
- Synthetic/Emulator-only Canonical candidate branch 호출

기존 공개 Response Contract를 깨지 않는다.

Legacy write 실패를 Canonical branch가 성공으로 바꾸지 않는다.

Canonical candidate 실패를 Production-style 성공으로 숨기지 않는다.

Canonical branch는 Legacy Authority를 변경하지 않는다.

## 6. Feature Gate

다음 값은 기본적으로 모두 false다.

- canonicalWriteEnabled=false
- dualWriteEnabled=false
- canonicalReadEnabled=false
- productionCanonicalWriteEnabled=false

Client는 이 값을 설정할 수 없다.

Production build 또는 실제 Firebase Project에서 Canonical Write가 켜지는
fallback을 만들지 않는다.

## 7. Emulator Escape Guard

Canonical Write는 다음 조건을 모두 충족할 때만 가능하다.

1. FIRESTORE_EMULATOR_HOST 존재
2. Firebase Project ID가 명시적인 emulator-safe project
3. productionCanonicalWriteEnabled=false
4. canonicalWriteEnabled=true가 Server-side Local Test Context에서 명시
5. Production deployment context가 아님

권장 emulator-safe Project ID 정책:

- demo-* 형태

조건 하나라도 실패하면 Canonical Write를 거부한다.

Error:

CANONICAL_WRITE_EMULATOR_ONLY

Production Project ID에서 Canonical Candidate Collection을 쓰는 코드를
실행할 수 없어야 한다.

## 8. Emulator Candidate Collections

허용 후보:

- __emulator_canonical_daily_checks/{opaqueServerRecordId}
- __emulator_canonical_idempotency/{scopedHash}

이 이름은 Local Emulator Test 전용이다.

Production schema 또는 기존 checkins collection을 변경하지 않는다.

## 9. Server Authority Gate

Canonical candidate write 전에 다음을 모두 Server가 검증한다.

- authenticationVerified
- actorRoleVerified
- approvalStatusVerified
- projectMembershipVerified
- serviceConsentVerified
- serviceConsentVersion
- verificationPerformedAt

Client에서 전달받은 actorId, role, project authority, consent authority를
신뢰하지 않는다.

하나라도 실패하면:

WRITE_REJECTED_BY_AUTHORITY_GATE

Canonical Write 없음.

## 10. Strict Canonical Validation

Canonical candidate payload는 ACRDC-0.1-DRAFT에 대해 closed validation한다.

Unknown top-level property를 허용하지 않는다.

Client injection 금지:

- actorId
- actorUid
- role
- email
- displayName
- consentVerified
- membershipVerified
- receivedAt
- serverTimestamp
- readiness
- risk
- prediction
- composite
- Staff processing state

Legacy request parser의 permissive behavior를 Canonical validation으로
그대로 가져오지 않는다.

기존 Legacy Request Contract 자체는 이번 단계에서 변경하지 않는다.

## 11. Idempotency

Canonical 5요소 Scope:

- authenticatedActorId
- verifiedProjectId
- productionDayKey
- questionnaireVersion
- idempotencyKey

동작:

same scope + same key + same canonical payload
→ SAME_LOGICAL_SUBMISSION

same scope + same key + changed canonical payload
→ IDEMPOTENCY_CONFLICT

different actor + same key
→ independent

different project + same key
→ independent

Concurrent identical request
→ Canonical record 최대 1 logical record

Replacement:
NOT_AUTHORIZED

Revision:
NOT_AUTHORIZED

## 12. Canonical Record Authority

Server-owned:

- actorId
- verifiedProjectId
- receivedAt
- recordId
- contractVersion
- registryVersion
- questionnaireVersion
- authority verification evidence

Client-owned claim을 Server-owned 값으로 단순 복사하지 않는다.

Opaque server record ID를 사용한다.

## 13. Body Region

ABR approved Region Code = 0.

따라서:

ASDC-PHY-02 ANSWERED
→ REJECT

bodyRegionAnsweredWrite=false

MISSING은 ACRDC가 허용하는 경우에만 처리한다.

임의 Region Code를 허용하지 않는다.

Body Region blocker가 다른 Canonical Question을 전역 차단하지 않는다.

## 14. Support

이번 구현에서 Support는 제외한다.

- support_request_status
- preferred_support_timing
- support_request_note

는 별도 Operational Event 구현 전까지 Canonical Emulator Write 후보에
포함하지 않는다.

Support absence를 NO 또는 UNSURE로 추론하지 않는다.

## 15. Legacy Composite

다음은 Canonical candidate record에 저장하지 않는다.

- readiness
- sceneRisk
- sceneStrain
- actionLevel
- status
- statusColor
- legacy subscores

Legacy derived value를 Canonical input으로 역산하지 않는다.

## 16. Logging

허용:

- contractVersion
- questionnaireVersion
- resultCode
- failureCode
- retryCount
- idempotencyOutcome
- emulatorGuardOutcome

금지:

- actor name
- email
- phone
- raw questionnaire answers
- raw support note
- raw body-region response
- auth token
- signed URL

Actor UID도 일반 log payload에 넣지 않는다.

## 17. Reconciliation

부분 실패를 자동 destructive correction하지 않는다.

금지:

- Legacy record delete
- Legacy overwrite
- Canonical record destructive rewrite
- Actor identity rewrite
- Missing Code inference

이번 단계에서 reconciliation은:

operatorReviewRequired=true

인 구조화된 상태만 생성한다.

자동 operator workflow는 만들지 않는다.

## 18. Firestore Rules

이번 Step에서는 firestore.rules를 수정하지 않는다.

Canonical candidate store는 Functions Admin SDK + Emulator-only guard로만
접근한다.

Actor 직접 Read:
NOT AUTHORIZED

TEAM CHIU 직접 Read:
NOT AUTHORIZED

Production Read:
NOT AUTHORIZED

향후 Read integration은 별도 승인 대상이다.

## 19. App Check

기존 Production App Check 경계를 약화시키지 않는다.

App Check global configuration을 수정하지 않는다.

Emulator Test가 기존 local emulator mode를 사용해야 한다면 해당 동작을
Test 문서에 명시하되 Production enforcement를 우회하는 Runtime fallback을
추가하지 않는다.

## 20. 승인 파일

다음만 변경 가능하다.

1. AWPIR IMPLEMENTATION_FILE_MATRIX에서
   ALLOW_IMPLEMENTATION_CANDIDATE로 지정된 정확한 파일

2. AWPIR IMPLEMENTATION_ALLOWLIST_CANDIDATE에서
   allowedFiles / allowedFunctions로 지정된 정확한 대상

3. AWPIR에서 NEW_FILE_CANDIDATE로 승인된 새 파일

4. Step 2F Emulator Test 파일

5. docs/actorlogy/emulator-canonical-write/**

6. artifacts/emulator-canonical-write/**

7. scripts/emulator-canonical-write-*.mjs

8. package.json의 Step 2F 전용 script

9. docs/actorlogy/spec-manifest.json

10. AGENTS.override.md

11. docs/actorlogy/CODEX_HANDOFF.md

12. 본 HUMAN-APPROVAL-014

AWPIR Candidate 밖의 Runtime 파일이 필요해지면 구현을 확대하지 말고
Blocker로 보고한다.

## 21. 절대 금지

- Actor UI 변경
- Staff UI 변경
- AMR 변경
- ACRDC 변경
- AQD 변경
- ARRA 변경
- Shadow 변경
- AWMD 변경
- AWPIR authoritative source 변경
- firestore.rules 변경
- storage.rules 변경
- Firebase config 변경
- 새로운 Production endpoint
- Production collection
- Historical migration
- Backfill
- Production deployment
- Production Firestore access
- Production user data
- Push
- PR
- Merge

## 22. 완료조건

1. Feature Gate default OFF
2. Emulator escape guard
3. Legacy authority 유지
4. Production canonical write impossible
5. Strict ACRDC validation
6. Server authority gate
7. 5-element idempotency
8. Retry-safe logical record
9. Mutated retry conflict
10. Body Region answered reject
11. Support deferred
12. Legacy composite excluded
13. PII-safe logging
14. Non-destructive reconciliation
15. firestore.rules unchanged
16. Runtime UI unchanged
17. Frozen stack unchanged
18. Emulator tests PASS
19. Unit PASS
20. Lint PASS
21. Frontend Build PASS
22. Functions Build PASS
23. Manifest PASS
24. Deploy/Migration/Production access 0

## 23. 승인 선언

나는 Actorlogy Product Owner로서 위 범위에 한해
Local Firebase Emulator 전용 Canonical Write Candidate 구현을 승인한다.

본 승인은 Production Write, Migration, Backfill, Deployment 또는
Canonical Authority 전환 승인이 아니다.

**PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE**
**MIGRATION AUTHORIZATION = NOT ACTIVE**
**CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE**

**승인자:** 강민균
**상태:** APPROVED