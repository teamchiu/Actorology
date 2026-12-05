# HUMAN-APPROVAL-026 v1.0.0

## Actorlogy Step 2L — Independent Local Pilot Readiness Acceptance Audit

**승인자:** 강민균
**역할:** TEAM CHIU 대표 / Actorlogy Product Owner
**승인일:** 2026-09-01 KST
**상태:** ACTIVE
**적용단계:** Step 2L Independent Acceptance Audit

## 1. Baselines

Step 2K frozen baseline:

7b13c4a033eeb7732ba8ba724dba01a2b13daf67

Step 2L implementation:

74cf9aead241a9315bd72df1c91df334491b1c06

Step 2L은 구현 완료 상태이나
Independent Acceptance Audit 전에는 FINAL ACCEPTED로 간주하지 않는다.

## 2. 감사 목적

다음을 독립 검증한다.

- replay protection default-OFF
- local/emulator-only activation
- limited-use token lifecycle
- consumed-token rejection
- IAM/service failure fail-closed
- Legacy authority preservation
- idempotency/retry separation
- offline queue token non-persistence
- retention dry-run only
- retention destructive action absence
- security alert exact closed contract
- privacy-safe logging
- Hosted E2E external execution absence
- dependency version isolation
- Rules/direct-read isolation
- Firebase/IAM external-change absence

## 3. AUDIT ONLY

이번 단계에서는 Runtime 기능을 수정하지 않는다.

기존 Step 2L tests를 수정하지 않는다.

package.json/package-lock.json을 수정하지 않는다.

Historical validator를 Step 2L에 맞게 완화하지 않는다.

## 4. 수정 가능 범위

- docs/actorlogy/pilot-readiness-acceptance-audit/**
- artifacts/pilot-readiness-acceptance-audit/**
- scripts/pilot-readiness-acceptance-audit-*.mjs
- docs/actorlogy/spec-manifest.json
- AGENTS.override.md
- docs/actorlogy/CODEX_HANDOFF.md
- HUMAN-APPROVAL-026

Audit script가 필요하면 node로 직접 실행한다.

새 package script 등록 금지.

## 5. 절대 수정 금지

- src/**
- functions/src/**
- existing tests
- Playwright configuration
- firestore.rules
- storage.rules
- firebase.json
- .firebaserc
- package.json
- package-lock.json
- Step 2L validators
- historical validators
- APRR
- APRIR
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

## 6. Replay Default-OFF Acceptance

실제 구현을 추적하여 확인:

pilotReplayProtectionEnabled=false by default

다음 일부 조건만으로 활성화되어서는 안 된다.

- client request
- query
- header
- cookie
- localStorage
- project value alone
- environment value alone
- App Check token presence alone

Production/Pilot activation path가 현재 존재하면 FAIL.

## 7. Replay Activation Guard

Replay 후보 활성화에는 설계된 모든 server-side readiness 조건이 필요해야 한다.

현재 실제 external Pilot readiness가 없으므로:

pilotProjectConfigured=false
hostedAppCheckE2EPassed=false

상태에서 activation impossible이어야 한다.

명시적 local test/emulator seam만 허용한다.

## 8. Client Token Lifecycle

독립적으로 확인:

- limited-use token은 network attempt 직전에만 취득
- offline queue에 저장되지 않음
- persistent storage에 저장되지 않음
- caller-supplied App Check header가 신뢰되지 않음
- retry attempt마다 새 acquisition path에 도달

token 값 자체를 audit log에 기록하지 않는다.

## 9. Backend Consumption

local approved seam에서만:

verifyToken(token, { consume: true })

동작을 확인한다.

alreadyConsumed == true
→ HTTP 401
→ APP_CHECK_REPLAY_REJECT
→ 다음 Auth/write middleware 실행 0
→ Legacy write 0
→ Canonical write 0

## 10. Failure Behavior

독립 검증:

IAM/permission failure
→ 503 APP_CHECK_CONSUMPTION_PERMISSION_DENIED
→ fail closed

App Check service/verification failure
→ 503 APP_CHECK_SERVICE_UNAVAILABLE
→ fail closed

missing/invalid required token
→ deny

어떤 오류도 standard/insecure fallback으로 이어지면 FAIL.

## 11. Replay vs Business Idempotency

확인:

App Check token uniqueness
!=
business idempotency uniqueness

fresh token + same logical retry
→ 기존 retry 의미 유지

fresh token + mutated retry
→ 기존 conflict/rejection 의미 유지

consumed token
→ replay rejection

새 Legacy public idempotency request field가 추가됐으면 FAIL.

LEGACY_BUSINESS_IDEMPOTENCY_DECISION_REQUIRED는 P1로 유지한다.

## 12. Legacy Authority

Step 2F ordering invariant 재확인:

Authentication
→ Approval/Membership
→ Consent
→ Legacy Validation
→ awaited Legacy Transaction Success
→ Canonical Candidate

legacyAccepted == false
→ canonicalRecordCreated == false

CANDIDATE_ONLY observed = 0

Replay 관련 코드가 Legacy persistence ordering을 변경했다면 FAIL.

## 13. Offline Queue

독립 static/dynamic audit:

- App Check token shaped field persistence = 0
- queue serialization에 token = 0
- queued record에 auth/App Check secret = 0
- rejected token persistence result = OFFLINE_QUEUE_TOKEN_PERSISTENCE_BLOCKED

## 14. Retention Acceptance

다음을 확인한다.

endedAt + 90 UTC calendar days

retentionExecutionEnabled=false

구현은:

- eligibility
- classification
- dry-run planning
- resumable planning
- operator approval requirement
- deterministic receipt

에 제한된다.

다음이 발견되면 FAIL:

- Firebase Admin production access
- Firestore read
- Firestore delete
- scheduled deletion deployment
- automatic destructive cleanup

## 15. Retention Classification

보존 class:

- consent
- security audit
- legal/contract
- de-identified aggregate
- final report

unknown:

OPERATOR_REVIEW_REQUIRED

분류 불명확 상태에서 delete candidate 자동 확정 금지.

## 16. Security Alert Acceptance

정확히 8개 critical security event class인지 확인한다.

1. PRIVACY_BOUNDARY_VIOLATION
2. UNAUTHORIZED_READ_ACCEPTED
3. UNAUTHORIZED_WRITE_ACCEPTED
4. PRODUCTION_ENVIRONMENT_ESCAPE
5. PROJECT_ISOLATION_BYPASS
6. AUTHORITY_BYPASS
7. APP_CHECK_BYPASS
8. CANONICAL_LEGACY_UNEXPLAINED_DATA_LOSS

추가 임의 security-critical event나 wildcard event type이 없어야 한다.

## 17. Alert Privacy / Action

Event metadata에 다음 금지:

UID
name
email
phone
token
raw body
raw questionnaire answers
support note
raw body-region value

Critical accepted breach 결과 후보:

CANONICAL_GATE_OFF_REQUIRED
operator review
Product Owner escalation

금지:

automatic delete
legacy rewrite
external notification delivery
automatic destructive rollback

## 18. Hosted E2E Boundary

HOSTED-01..06 contract/harness 존재 확인.

그러나 실제 상태는:

NOT_RUN_EXTERNAL_AUTHORIZATION_REQUIRED

이어야 한다.

다음 외부 동작 0:

- Firebase Hosting request
- real App Check token request
- IAM operation
- Pilot Firebase project access
- Production Firebase access

Hosted 테스트를 PASS로 위조하는 local bypass가 있으면 FAIL.

## 19. Dependency Isolation

7b13c4a..74cf9ae 비교:

package dependency versions unchanged.

특히:

react-router
react-router-dom
firebase-admin
@google-cloud/storage
fast-xml-parser

버전 변경 0.

npm audit fix/update/install에 의한 lockfile dependency resolution 변경 0.

두 High advisory는 Pilot blocker/acceptance item으로 유지 가능하다.

## 20. Rules / Direct Read

다음 diff 0:

firestore.rules
storage.rules

다음 신규 구현 0:

Actor canonical self-read
Actor cross-user canonical read
TEAM CHIU canonical direct read
Production raw direct read
Research direct read
Canonical read UI

## 21. Body / Support

ASDC-PHY-02 ANSWERED = BLOCKED

Support = DEFERRED

Step 2L 때문에 변경되지 않았음을 확인한다.

## 22. Independent Negative Probes

기존 Step 2L tests만 신뢰하지 않는다.

최소 독립 audit probes:

A.
default environment
→ replay protection inactive

B.
client replay flag spoof
→ inactive

C.
local seam without demo-* project
→ inactive

D.
local seam without emulator evidence
→ inactive

E.
consumed token
→ 401 replay reject
→ no downstream write

F.
IAM consumption failure
→ 503
→ no downstream write

G.
offline queue token-shaped field
→ persistence reject

H.
retention execution request with default OFF
→ no deletion capability

I.
unknown retention classification
→ OPERATOR_REVIEW_REQUIRED

J.
security event containing PII-shaped metadata
→ reject

## 23. Existing Regression

재실행:

Step 2I Functions Emulator suite
Step 2I Rules Emulator suite
Step 2F official emulator suite

Step 2F expected:

38/38 PASS

EWAA-001 포함.

Idempotency regression 재실행.

첫 실행에서 infrastructure/socket timeout이 발생하면
코드를 수정하지 않고 원인을 기록한 후 동일 suite 재실행 가능하다.

Functional assertion failure와 infrastructure failure를 구분한다.

## 24. Full Validation

실행:

Step 2L validator
Step 2L local tests
Independent audit probes

npm test
npm run lint
npm run build
npm --prefix functions run build

Frozen canonical validators.

## 25. Historical Validators

Step 2L 이전 runtime pin을 요구하는 historical validator는
승인된 Step 2L diff 때문에 실패할 수 있다.

그 경우:

NOT_APPLICABLE_AFTER_AUTHORIZED_STEP_2L_IMPLEMENTATION

로 기록한다.

Historical validator를 수정하지 않는다.

단 반드시:

- Step 2L exact scope validation PASS
- direct git diff audit PASS
- independent hash audit PASS

해야 한다.

## 26. Direct Diff Audit

직접 검토:

7b13c4a033eeb7732ba8ba724dba01a2b13daf67
..
74cf9aead241a9315bd72df1c91df334491b1c06

APRIR candidate matrix와 대조한다.

승인된 Runtime/Test scope 밖 functional diff = 0 필수.

Audit branch 자체의 Runtime/Test diff = 0 필수.

## 27. Frozen Isolation

다음 diff 0:

AMR
ACRDC
AQD
ARRA
Shadow
AWMD
AWPIR
APPHR
APHIR
APRR
APRIR
firestore.rules
storage.rules
firebase.json
.firebaserc

Production implementation_allowlist unchanged.

## 28. External Change Audit

다음은 0이어야 한다.

Firebase external project access
Firebase project creation
IAM binding
App Check registration
App Check enforcement external change
Hosting deployment
Functions deployment
Monitoring setup
Production read
Production write
real deletion
Migration
Backfill
Push
PR
Merge

## 29. Manifest

HUMAN-APPROVAL-026과 Audit docs/artifacts/scripts 등록.

검증:

JSON PASS
duplicate IDs 0
duplicate paths 0
absolute paths 0
missing 0
SHA mismatch 0
Production implementation_allowlist unchanged

## 30. Acceptance Documents

최소:

docs/actorlogy/pilot-readiness-acceptance-audit/

STEP-2L-ACCEPTANCE-AUDIT.md
REPLAY_ACCEPTANCE_AUDIT.md
ACTIVATION_GUARD_AUDIT.md
LEGACY_AUTHORITY_REAUDIT.md
OFFLINE_TOKEN_PERSISTENCE_AUDIT.md
RETENTION_SAFETY_AUDIT.md
SECURITY_ALERT_AUDIT.md
HOSTED_E2E_BOUNDARY_AUDIT.md
DEPENDENCY_ISOLATION_AUDIT.md
RULES_DIRECT_READ_ISOLATION.md
RUNTIME_SCOPE_AUDIT.md
EXTERNAL_CHANGE_AUDIT.md
FINAL_ACCEPTANCE_EVIDENCE.md
STEP-2L-FINAL-LIMITATIONS.md

## 31. Final Gate

다음이 모두 PASS하면:

STEP 2L LOCAL PILOT READINESS ACCEPTANCE AUDIT PASS

STEP 2L FINAL ACCEPTED AND FROZEN

필수:

- replay default OFF
- current Pilot activation impossible
- consumed token rejected
- IAM/service failure fail closed
- token persistence 0
- Legacy authority preserved
- CANDIDATE_ONLY 0
- retry/idempotency semantics preserved
- retention execution OFF
- actual deletion 0
- exactly 8 security events
- PII-free alert payload
- external alert delivery 0
- Hosted E2E execution 0
- dependency versions unchanged
- Rules unchanged
- direct read 0
- Body blocked
- Support deferred
- Step 2I regressions PASS
- Rules emulator PASS
- Step 2F 38/38 PASS
- Unit 0 FAIL
- Lint PASS
- Frontend Build PASS
- Functions Build PASS
- Frozen isolation PASS
- Manifest PASS
- Firebase external access 0
- IAM change 0
- Deploy 0
- Push 0

## 32. Next Eligibility

PASS 후:

ELIGIBLE FOR STEP 2M FIREBASE PILOT ENVIRONMENT EXTERNAL CHANGE AUTHORIZATION REVIEW

아직:

FIREBASE EXTERNAL CHANGE AUTHORIZATION = NOT ACTIVE
HOSTED APP CHECK E2E AUTHORIZATION = NOT ACTIVE
IAM CHANGE AUTHORIZATION = NOT ACTIVE
PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
DEPLOYMENT AUTHORIZATION = NOT ACTIVE

## 33. Remaining Pilot Blockers

최소:

- Dedicated Pilot Firebase project exact identity
- IAM principal/binding
- Hosted 6-case App Check E2E
- authoritative endedAt/disposition integration
- external monitoring/runbook
- Legacy business idempotency P1
- two High advisory remediation/security acceptance

## 34. 승인 선언

나는 Actorlogy Product Owner로서
Step 2L Independent Local Acceptance Audit만 승인한다.

Cloud 변경 및 Pilot 활성화는 승인하지 않는다.

**승인자:** 강민균
**상태:** APPROVED