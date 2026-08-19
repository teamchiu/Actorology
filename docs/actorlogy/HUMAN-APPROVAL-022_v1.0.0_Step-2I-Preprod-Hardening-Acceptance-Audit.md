# HUMAN-APPROVAL-022 v1.0.0

## Actorlogy Step 2I — Independent Pre-Production Hardening Acceptance Audit

**승인자:** 강민균
**역할:** TEAM CHIU 대표 / Actorlogy Product Owner
**승인일:** 2026-08-19 KST
**상태:** ACTIVE
**적용단계:** Step 2I Independent Acceptance Audit

## 1. 선행조건

Step 2I implementation HEAD:

defee8895f7f0d65589a1acec0e2587b3d57fa94

Step 2H baseline:

34fd3ef5a7a2d40459aa54bb3c91278311bfd8ca

Step 2I implementation은 완료되었으나
Independent Acceptance Audit 전에는 Final Accepted로 간주하지 않는다.

## 2. 감사 목적

Step 2I Pre-Production Hardening 구현을 독립적으로 검증한다.

주요 대상:

- App Check fail-closed behavior
- Feature Gate fail-closed behavior
- Environment / Project Guard
- Production-project-unresolved guard
- Legacy authority preservation
- EWAA endpoint ordering
- Rules default deny
- Direct-read isolation
- Privacy-safe observability
- Non-destructive reconciliation
- Idempotency regression
- Production escape prevention
- Threat-control implementation
- Runtime / Rules / Firebase isolation

## 3. 감사 전용 원칙

이번 단계는 AUDIT ONLY다.

Runtime 기능 수정 금지.

기존 Step 2I Test를 PASS시키기 위한 수정 금지.

기존 historical validator를 완화하거나 수정하지 않는다.

## 4. Historical Validator 처리

다음 검사기는 Step 2I 승인 Runtime 구현 이전의 invariant를 포함할 수 있다.

- emulator-write:check-scope
- APPHR historical runtime drift checks
- APHIR historical runtime drift checks

승인된 Step 2I Runtime 변경 때문에 실패하는 경우:

NOT_APPLICABLE_AFTER_AUTHORIZED_STEP_2I_IMPLEMENTATION

로 기록한다.

단, 이것은 실제 unauthorized diff를 무시한다는 뜻이 아니다.

Step 2I 전용 scope validator와 직접 Git diff/hash audit가 반드시 PASS해야 한다.

Historical validator 자체는 수정하지 않는다.

## 5. 승인된 감사 작업

- 별도 Local Audit Branch
- Runtime Source read-only inspection
- Hash pin
- Git diff audit
- Step 2I validator 재실행
- Functions Emulator 재실행
- Firestore Rules Emulator 재실행
- Step 2F regression 재실행
- Independent negative security probes
- Browser E2E 재실행
- Logging/privacy static audit
- Production escape static/dynamic audit
- Dependency advisory evidence capture
- Manifest audit
- Audit 문서/artifact 생성
- Audit-only local commit

## 6. 수정 가능 범위

- docs/actorlogy/preproduction-hardening-acceptance-audit/**
- artifacts/preproduction-hardening-acceptance-audit/**
- scripts/preprod-hardening-acceptance-audit-*.mjs
- docs/actorlogy/spec-manifest.json
- AGENTS.override.md
- docs/actorlogy/CODEX_HANDOFF.md
- HUMAN-APPROVAL-022

package.json 수정 금지.

새 audit script가 필요한 경우 package script로 등록하지 않고
node 명령으로 직접 실행한다.

## 7. 절대 수정 금지

- functions/src/**
- firestore.rules
- storage.rules
- firebase.json
- .firebaserc
- src/**
- Existing Step 2F tests
- Existing Step 2I tests
- Playwright config
- package.json
- package-lock.json
- Step 2F scope checker
- Step 2G validators
- Step 2H validators
- Step 2I validator
- AMR
- ACRDC
- AQD
- ARRA
- Shadow
- AWMD
- AWPIR
- APPHR
- APHIR
- Production implementation_allowlist

## 8. App Check Acceptance

독립적으로 확인:

Missing token
→ Canonical Production Candidate DENY

Invalid token
→ DENY

Verification error
→ DENY

Missing config
→ DENY

Malformed config
→ DENY

Unknown environment
→ DENY

Production bypass fallback
→ 0

Emulator bypass는 다음이 모두 있을 때만 가능:

- emulator evidence
- local/test environment
- explicit local condition

## 9. Feature Gate Acceptance

다음 default 확인:

canonicalWriteEnabled=false
canonicalReadEnabled=false
dualWriteEnabled=false
productionCanonicalWriteEnabled=false

다음 입력으로 ON 불가:

body
query
header
cookie
localStorage/client state

Config missing/parse error/unknown environment/project mismatch는
OFF여야 한다.

## 10. Production Project Unresolved Invariant

정확한 Production Firebase Project ID는 아직 미결정이다.

따라서:

productionProjectConfigured=false
productionPilotEligible=false
productionCanonicalWriteEligible=false

가 실제 구현에서 유지되는지 확인한다.

Production ID guess/hardcode 발견 시 FAIL.

## 11. Legacy Authority / EWAA

반드시 다음 ordering을 재감사한다.

Authentication
→ Approval/Membership
→ Consent
→ Legacy Validation
→ awaited Legacy Transaction
→ Legacy Success
→ Canonical Candidate

Invariant:

legacyAccepted == false
→ canonicalRecordCreated == false

CANDIDATE_ONLY observed = 0

## 12. Rules Acceptance

firestore.rules를 수정하지 않은 상태에서 실제 Emulator로:

- unauthenticated canonical access DENY
- actor direct canonical read DENY
- cross-user DENY
- TEAM CHIU direct canonical read DENY
- production role raw read DENY
- unknown role DENY
- client canonical write DENY

7/7 PASS 필수.

## 13. Direct Read Acceptance

다음 구현이 존재하면 FAIL:

- Actor canonical self-read route
- Actor canonical self-read Rules allow
- Actor cross-read
- TEAM CHIU canonical direct read
- Production raw-response direct read
- Research direct read
- New canonical read UI

## 14. Independent Negative Probes

기존 suite만 신뢰하지 않는다.

최소 독립 probe:

A. malformed App Check config
→ canonical candidate 0

B. unknown environment
→ canonical candidate 0

C. non-approved/non-demo project
→ canonical candidate 0

D. client body gate spoof
→ canonical candidate 0

E. query/header/cookie gate spoof
→ canonical candidate 0

F. invalid Legacy + otherwise valid Canonical
→ Legacy 0
→ Canonical 0

G. Production project unresolved state
→ production canonical candidate impossible

H. client direct canonical Firestore write
→ DENY

필요한 audit-only script는 승인된 audit script path에만 생성한다.

## 15. Functions Emulator Acceptance

공식 Step 2I security suite 전체 재실행.

현재 기대:

14/14 PASS

실제 공식 count가 정당하게 다르면 전체 scenario 목록과 이유를 보고한다.

## 16. Step 2F Regression Acceptance

공식 Step 2F emulator suite:

38/38 PASS

필수.

특히 EWAA-001 invariant 재확인.

## 17. Idempotency

다시 확인:

same retry
mutated retry
different actor same key
different project same key
concurrent identical
concurrent mutated

기존 5-element scope semantics가 유지돼야 한다.

## 18. Browser E2E

현재 기대:

7 PASS
0 FAIL
3 BLOCKED_BY_LOCAL_APP_CHECK_TEST_ENVIRONMENT

독립적으로 재실행한다.

기존 3개 blocked scenario를 통과시키기 위해
insecure App Check bypass를 추가하지 않는다.

Blocked scenario는 Step 2I Acceptance PASS와 공존할 수 있다.

단:

PRODUCTION PILOT ELIGIBILITY blocker로 유지한다.

## 19. Logging Privacy

functions/src/**의 Step 2I 관련 logging 위치를 모두 조사한다.

금지:

- UID
- name
- email
- phone
- auth token
- raw request body
- raw questionnaire answers
- raw support note
- raw body-region value

허용된 closed metadata만 존재해야 한다.

## 20. Reconciliation / Rollback

확인:

automatic delete = 0
legacy overwrite = 0
historical canonical rewrite = 0
identity rewrite = 0
missingCode inference = 0

Fail-safe action:

Canonical Gate OFF
Legacy Authority preserved

## 21. Frozen / Runtime Diff Audit

직접 Git diff로:

34fd3ef..defee88

을 조사한다.

APHIR exact allowlist와 대조한다.

승인 Runtime diff만 존재해야 한다.

또한 Audit Branch가 추가한 functional Runtime diff는 0이어야 한다.

다음은 diff 0:

Actor UI
Staff UI
firestore.rules
storage.rules
firebase.json
.firebaserc
AMR
ACRDC
AQD
ARRA
Shadow
AWMD
AWPIR
APPHR
APHIR
Production implementation_allowlist

## 22. Step 2I Scope Validator

Repository에 실제 존재하는 Step 2I validator command를 확인하여 실행한다.

필수:

Step 2I exact approved Runtime scope PASS
Unauthorized Runtime diff 0
Rules diff 0
Firebase config diff 0
UI diff 0
Frozen source diff 0
Production allowlist diff 0

Historical scope checker 실패를 대신 PASS시키려 하지 않는다.

## 23. Dependency Advisory Review

기존 보고된 npm audit advisory를 증거로 남긴다.

가능하면:

npm audit --json

을 read-only로 실행할 수 있다.

금지:

npm audit fix
npm audit fix --force
dependency 자동 upgrade

기록:

severity
dependency
direct/transitive
runtime/dev
approved production path relevance
recommendedDisposition

Network 또는 registry 문제로 audit 재실행 불가하면
기존 install output evidence를 사용하고 NOT_REVERIFIED로 표시한다.

Critical/High runtime advisory가 실제 Pilot runtime path에 직접 영향을 주는 것으로
확인되면 Pilot blocker로 남긴다.

Step 2I Runtime 코드를 임의 수정하지 않는다.

## 24. App Check Replay / Token Consumption

이번 Audit에서 정책을 발명하지 않는다.

현재 미결정:

APP_CHECK_REPLAY_TOKEN_CONSUMPTION_POLICY
= PRODUCT_OWNER_DECISION_REQUIRED

Step 2I Final Acceptance 자체는 가능하다.

단 Production Pilot 진입 전 해결해야 할 blocker로 유지한다.

## 25. Full Validation

실행:

- Step 2I validator
- Step 2I Functions Emulator suite
- Rules Emulator suite
- Step 2F Emulator suite
- Browser E2E approved local suite

그리고:

npm test
npm run lint
npm run build
npm --prefix functions run build

Frozen canonical validator/drift도 실행한다.

Historical APPHR/APHIR runtime drift가 승인된 Step 2I diff 때문에 실패한다면
정확한 이유를 기록하고 수정하지 않는다.

## 26. Manifest Audit

등록:

- HUMAN-APPROVAL-022
- Acceptance Audit documents/artifacts

확인:

JSON PASS
duplicate ID 0
duplicate path 0
absolute path 0
missing registered file 0
SHA mismatch 0
Production implementation_allowlist unchanged

## 27. Acceptance Documents

최소:

docs/actorlogy/preproduction-hardening-acceptance-audit/

STEP-2I-ACCEPTANCE-AUDIT.md
APP_CHECK_ACCEPTANCE_AUDIT.md
FEATURE_GATE_ACCEPTANCE_AUDIT.md
PRODUCTION_ESCAPE_AUDIT.md
LEGACY_AUTHORITY_REAUDIT.md
RULES_DEFAULT_DENY_REAUDIT.md
DIRECT_READ_ISOLATION_AUDIT.md
LOGGING_PRIVACY_AUDIT.md
DEPENDENCY_ADVISORY_REVIEW.md
BROWSER_E2E_ACCEPTANCE.md
RUNTIME_ISOLATION_AUDIT.md
FINAL_ACCEPTANCE_EVIDENCE.md
STEP-2I-FINAL-LIMITATIONS.md

## 28. Final Acceptance Gate

다음이 모두 PASS면:

STEP 2I PRE-PRODUCTION HARDENING ACCEPTANCE AUDIT PASS

STEP 2I FINAL ACCEPTED AND FROZEN

필수:

- App Check fail-closed PASS
- Feature Gate fail-closed PASS
- Environment/project guard PASS
- Production project unresolved => production write impossible
- Client gate activation 0
- Rules Emulator 7/7 PASS
- Functions Emulator all PASS
- Step 2F 38/38 PASS
- CANDIDATE_ONLY 0
- Idempotency regression PASS
- Direct read implementation 0
- Rules unchanged
- UI unchanged
- Frozen sources unchanged
- Privacy-safe logging PASS
- Non-destructive reconciliation PASS
- npm test 0 FAIL
- lint PASS
- frontend build PASS
- functions build PASS
- Manifest PASS
- Production access 0
- Deploy 0
- Migration 0
- Backfill 0
- Push 0

Browser external App Check 3건은 BLOCKED 상태를 허용하지만
Pilot blocker로 남긴다.

## 29. Next Eligibility

PASS 후:

ELIGIBLE FOR STEP 2J PILOT READINESS GAP-CLOSURE REVIEW

아직:

PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
MIGRATION AUTHORIZATION = NOT ACTIVE
CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE
DEPLOYMENT AUTHORIZATION = NOT ACTIVE

## 30. Step 2J로 넘길 blocker

최소 다음을 명시한다.

- Production Firebase project ID
- 3 blocked external App Check Browser E2E
- App Check replay/token-consumption policy
- Retention policy
- Quantitative alert thresholds
- Exact Pilot size
- Applicable dependency security advisories

## 31. 승인 선언

나는 Actorlogy Product Owner로서
Step 2I Independent Acceptance Audit만 승인한다.

Production Write, Pilot, Deployment는 승인하지 않는다.

**승인자:** 강민균
**상태:** APPROVED