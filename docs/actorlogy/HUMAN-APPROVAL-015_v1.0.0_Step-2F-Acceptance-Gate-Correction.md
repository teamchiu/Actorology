# HUMAN-APPROVAL-015 v1.0.0

## Actorlogy Step 2F — Acceptance Gate Correction Authorization

**승인자:** 강민균
**역할:** TEAM CHIU 대표 / Actorlogy Product Owner
**승인일:** 2026-08-12 KST
**상태:** ACTIVE
**적용단계:** Step 2F Acceptance Gate Correction
**선행조건:** Step 2F Emulator Implementation Complete, Final Acceptance Pending

## 1. 승인 목적

Step 2F 구현 후 남은 두 Validation 불일치를 보정한다.

1. 기존 UI Smoke Test의 stale expectation
2. Step 2E Review-only runtime-diff validator의 Step 2F 부적합성

Step 2F Canonical Write 구현 의미를 변경하지 않는다.

## 2. Product Owner 결정

Step 2E의 write-review:check-drift는
"Implementation 전 Runtime Diff 0"을 검증하는 Review-phase invariant이다.

Step 2F에서는 승인된 Functions Runtime Diff가 존재하므로
해당 검사를 느슨하게 변경하거나 PASS시키지 않는다.

Step 2E validator는 Frozen 상태로 유지한다.

대신 Step 2F에는 별도의 Approved Implementation Scope 검사를 사용한다.

이 검사는 Step 2E AWPIR Allowlist와 HUMAN-APPROVAL-014 범위를 근거로
승인된 Runtime Diff만 존재하는지 검증해야 한다.

## 3. 승인된 작업

- 실패한 smoke.test.tsx 원인 분석
- baseline의 동일 Test와 현재 Test 비교
- UI 변경 없이 stale expectation만 최소 정정
- Step 2F 전용 approved-runtime-diff validator 추가
- AWPIR Allowlist 기반 변경 파일·symbol 범위 검증
- Step 2E write-review:check-drift는 변경하지 않음
- Step 2F 문서 Acceptance Criteria 보정
- 관련 Test 추가 또는 보정
- Manifest 갱신
- 전체 Unit Test 재실행
- Emulator 31개 Scenario 재실행
- Lint·Frontend Build·Functions Build 재실행
- 승인범위 내 Local Commit

## 4. 승인 가능한 파일

- 실제 기존 smoke.test.tsx 한 파일
- scripts/emulator-canonical-write-*.mjs
- Step 2F 전용 신규 scope validator/test
- docs/actorlogy/emulator-canonical-write/**
- docs/actorlogy/spec-manifest.json
- package.json의 Step 2F scope-check script
- AGENTS.override.md
- docs/actorlogy/CODEX_HANDOFF.md
- 본 승인문서

## 5. 절대 금지

- Actor UI 수정
- Staff UI 수정
- functions/src/routes/me.ts 동작 변경
- functions/src/writePath/** 동작 변경
- Step 2E write-review validator 수정
- AMR 수정
- ACRDC 수정
- AQD 수정
- ARRA 수정
- Shadow 수정
- AWMD 수정
- AWPIR authoritative source 수정
- firestore.rules 수정
- storage.rules 수정
- Firebase config 수정
- Emulator write 의미 변경
- Production write
- Migration
- Backfill
- Deploy
- Push
- PR
- Merge
- Production data access

## 6. Smoke Test 보정 조건

smoke.test.tsx는 다음이 모두 확인된 경우에만 수정한다.

- Step 2F baseline과 현재 UI source diff = 0
- 해당 smoke test file 자체도 Step 2F에서 변경되지 않았음
- 실패 expectation이 현재 frozen Actor Home 구조보다 오래된 UI를 가리킴
- 테스트를 고쳐도 제품 behavior가 바뀌지 않음

수정 시 과거 Questionnaire heading에 결합하지 말고
현재 Actor Home의 안정적인 사용자-visible landmark를 검증한다.

조건이 충족되지 않으면 TEST_CORRECTION_NOT_AUTHORIZED로 중단한다.

## 7. Step 2F Scope Validator

새 Validator는 최소 다음을 검증한다.

- baseline = Step 2E final commit
- Functions Runtime Diff는 AWPIR ALLOW_IMPLEMENTATION_CANDIDATE 또는
  NEW_FILE_CANDIDATE 범위에만 존재
- functions/src/routes/me.ts는 승인 Symbol 범위만 변경
- functions/src/writePath/**만 승인된 신규 Runtime module
- Actor UI diff 0
- Staff UI diff 0
- firestore.rules diff 0
- storage.rules diff 0
- Firebase config diff 0
- Frozen Source diff 0
- Production implementation_allowlist diff 0
- Feature Gate default OFF
- Production canonical write false
- Migration/backfill authority false

Step 2E write-review:check-drift를 대체하거나 수정하지 않는다.

## 8. 완료조건

1. Smoke test 원인 증명
2. UI diff 0 유지
3. stale test만 최소 정정
4. 전체 npm test PASS
5. Step 2F approved-scope check PASS
6. Emulator integration 31/31 PASS
7. Step 2F unit PASS
8. Feature Gate default OFF
9. Production escape guard PASS
10. Legacy authority 유지
11. Frozen Source 유지
12. Rules diff 0
13. Lint PASS
14. Frontend Build PASS
15. Functions Build PASS
16. Manifest PASS
17. Production/Migration/Backfill/Deploy/Push 0

## 9. 승인 선언

나는 Actorlogy Product Owner로서 위 Validation 보정만 승인한다.

Step 2F Runtime 구현 자체의 기능 확대는 승인하지 않는다.

**PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE**
**MIGRATION AUTHORIZATION = NOT ACTIVE**
**CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE**

**승인자:** 강민균
**상태:** APPROVED