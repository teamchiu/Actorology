# HUMAN-APPROVAL-019 v1.0.0

## Actorlogy Step 2G — Pre-Production Hardening Design Review Authorization

**승인자:** 강민균
**역할:** TEAM CHIU 대표 / Actorlogy Product Owner
**승인일:** 2026-08-19 KST
**상태:** ACTIVE
**적용단계:** Step 2G — Pre-Production Hardening Design Review
**선행조건:** Step 2F Final Accepted and Frozen

## 1. 승인 목적

Step 2F에서 Local Firebase Emulator 전용으로 검증된 Canonical Write Candidate를
Production Pilot 후보로 검토하기 전에 필요한 보안, 운영, 접근제어,
Rollback, Reconciliation, Observability 및 E2E 조건을 설계 수준에서 확정한다.

이번 단계는 Production 구현 또는 배포 단계가 아니다.

## 2. Frozen Baseline

다음 체계는 Frozen 상태를 유지한다.

- AMR-1.0-DRAFT
- ACRDC-0.1-DRAFT
- AQD-0.1-DRAFT
- ARRA-0.1-DRAFT
- Shadow Compatibility
- AWMD-0.1-DRAFT
- AWPIR-0.1-DRAFT
- Step 2F Emulator-only Canonical Write implementation
- EWAA-001 corrected endpoint ordering

Step 2G는 위 구현의 동작을 변경하지 않는다.

## 3. Step 2G 검토 대상

다음을 설계·검토한다.

- Production App Check enforcement
- Firestore Rules architecture
- Canonical direct-read policy
- Actor self-read policy
- TEAM CHIU project-scoped read policy
- Production individual access prohibition
- Feature Gate fail-closed design
- Environment identity and project allowlist
- Production escape prevention
- Production collection naming and isolation
- Server-only write authority
- Idempotency persistence design
- Rollback runbook
- Reconciliation ownership
- Privacy-safe observability
- Alerting and incident response
- Deployment preflight
- Emulator integration requirements
- Browser E2E requirements
- Security/Privacy review checklist
- Production Pilot entry criteria
- Production Pilot stop criteria
- Production Pilot rollback criteria

## 4. 승인된 작업

- 별도 Local Design Review Branch 생성
- Step 2F Runtime Source read-only inspection
- Firestore Rules read-only inspection
- Firebase/App Check configuration read-only inspection
- Production hardening architecture source 생성
- Rules change proposal 작성
- App Check enforcement proposal 작성
- Direct-read access matrix 작성
- Feature Gate hardening design
- Environment/project guard design
- Rollback runbook design
- Reconciliation operating model
- Observability/alerting design
- Deployment preflight checklist
- Emulator/E2E matrix
- Threat model
- Pilot entry/stop/rollback criteria
- Synthetic security scenarios
- Design validators
- Documentation
- Manifest 추적성
- 승인범위 내 Local Documentation Commit

## 5. 수정 허용 범위

- shared/preproduction-hardening-review/**
- scripts/preproduction-hardening-*.mjs
- docs/actorlogy/preproduction-hardening/**
- artifacts/preproduction-hardening/**
- src/__tests__의 Step 2G design-review 전용 신규 Test
- package.json의 Step 2G design-review script
- docs/actorlogy/spec-manifest.json
- AGENTS.override.md
- docs/actorlogy/CODEX_HANDOFF.md
- 본 HUMAN-APPROVAL-019

## 6. Read-only 대상

다음은 읽을 수 있으나 수정할 수 없다.

- functions/src/routes/me.ts
- functions/src/writePath/**
- firestore.rules
- storage.rules
- firebase.json
- .firebaserc
- App Check 관련 source/config
- Actor UI
- Staff UI
- Existing integration/E2E tests
- Frozen canonical stack

## 7. 절대 금지

- Production Write 활성화
- Canonical Primary 활성화
- Migration
- Backfill
- Deployment
- Push
- PR
- Merge
- 실제 Production Firebase Read
- 실제 Production Firebase Write
- firestore.rules 수정
- storage.rules 수정
- firebase.json 수정
- .firebaserc 수정
- Functions Runtime 수정
- Actor UI 수정
- Staff UI 수정
- implementation_allowlist 변경
- App Check enforcement 실제 변경
- Feature Gate 실제 Production 활성화

## 8. App Check 원칙

Production Canonical Write 후보는 App Check 경계가 명확해야 한다.

설계는 최소 다음을 포함한다.

- Production enforcement required 여부
- Emulator bypass와 Production enforcement 분리
- Fail-open 금지
- Missing/invalid token 처리
- Development/Test/Production 환경 분리
- App Check 우회 fallback 금지
- Enforcement regression test

현재 Source의 App Check가 PARTIAL이면
Production Pilot Entry Criteria에서 blocker로 유지한다.

## 9. Firestore Rules 원칙

Production Canonical Store에 대해 다음을 설계한다.

- Client direct write = false
- Actor cross-user read = false
- Production individual read = false
- Server write authority
- Actor self-read 필요 여부
- TEAM CHIU project-scoped read 필요 여부
- Research read는 separate consent 없이는 false
- support/body note privacy
- default deny

실제 Rules는 수정하지 않는다.

## 10. Direct Read 정책

다음 각각을 별도 결정한다.

- ACTOR_SELF_READ
- TEAM_CHIU_PROJECT_SCOPED_READ
- PRODUCTION_READ
- RESEARCH_READ

각 상태:

ALLOW_CANDIDATE
DENY
DEFER
SEPARATE_AUTHORIZATION_REQUIRED

Production individual raw response read는 반드시 DENY.

## 11. Feature Gate Hardening

Production 후보 Gate는 다음 특성이 필요하다.

- server-owned
- default OFF
- fail closed
- environment scoped
- project scoped
- explicit Product Owner approval required
- client mutation impossible
- config missing => OFF
- parsing error => OFF
- unknown environment => OFF

Gate failure가 Production canonical write를 ON으로 만들 수 없어야 한다.

## 12. Environment Guard

Production Pilot 전 명시해야 한다.

- exact allowed project ID
- exact environment
- emulator project pattern
- production project allowlist
- project mismatch behavior
- environment mismatch behavior

단, 이번 단계에서 실제 Production Project ID를 allowlist에 추가하지 않는다.

## 13. Rollback 원칙

Rollback runbook은 최소 다음을 포함한다.

- trigger
- owner
- authority
- feature gate OFF
- Canonical candidate stop
- Legacy authority preservation
- data reconciliation
- evidence capture
- incident severity
- communication path
- restart criteria

자동 destructive data rollback은 금지한다.

## 14. Reconciliation 운영 책임

반드시 Owner 역할을 결정한다.

후보:

TEAM_CHIU_LEAD
SYSTEM_OPERATOR
PRODUCT_OWNER_APPROVAL_REQUIRED

다음을 자동 수정하지 않는다.

- identity
- missing response
- Legacy data
- Canonical historical record

Reconciliation은 evidence 기반 operator-reviewed process로 설계한다.

## 15. Observability

허용되는 metadata만 설계한다.

- environment
- project class
- contract version
- questionnaire version
- result code
- failure code
- feature gate state
- App Check outcome
- authority gate outcome
- idempotency outcome
- latency bucket
- retry count
- reconciliation required

금지:

- raw questionnaire response
- raw support note
- raw body region
- email
- phone
- actor name
- auth token
- UID in general operational logs

## 16. Pilot Entry Criteria

Production Pilot 이전 최소조건:

- App Check enforcement design approved
- Rules implementation approved and tested
- Production gate fail-closed implemented
- project/environment guard implemented
- Authority Gate tested
- Idempotency tested
- Rollback runbook tested
- Reconciliation owner assigned
- Observability privacy review passed
- Emulator integration passed
- Browser E2E passed
- Security threat review passed
- No unresolved P0/P1 security finding
- Product Owner explicit Pilot authorization

현재 조건을 충족했다고 자동 표시하지 않는다.

## 17. Pilot Stop Criteria

최소:

- privacy boundary violation
- unauthorized read
- unauthorized write
- environment/project escape
- authority bypass
- idempotency divergence
- unexplained Canonical/Legacy divergence
- unexpected data loss
- schema/version mismatch
- App Check enforcement regression

해당 발생 시 fail-closed + Canonical gate OFF 후보.

## 18. Body Region

Approved ABR codes = 0.

따라서 Production Pilot 후보에서도:

ASDC-PHY-02 ANSWERED
= BLOCKED

Body Region은 별도 승인 전까지 활성화하지 않는다.

## 19. Support

Support는 Step 2F에서 deferred 상태다.

Production hardening 범위에도 포함하지 않는다.

별도 operational-event authorization 필요.

## 20. 완료조건

1. 단일 Authoritative Hardening Review Source
2. Step 2F frozen hash pin
3. App Check design
4. Rules design
5. Direct-read policy
6. Production individual read denied
7. Feature Gate fail-closed
8. Environment guard design
9. Rollback runbook
10. Reconciliation ownership
11. Privacy-safe observability
12. Incident response design
13. Emulator test requirements
14. Browser E2E requirements
15. Threat model
16. Pilot entry criteria
17. Pilot stop criteria
18. Pilot rollback criteria
19. Body Region blocked
20. Support deferred
21. Runtime diff 0
22. Rules diff 0
23. Frozen source diff 0
24. Unit PASS
25. Lint PASS
26. Builds PASS
27. Manifest PASS
28. Production access/deploy/migration/push 0

## 21. 승인 선언

나는 Actorlogy Product Owner로서
Step 2G Pre-Production Hardening Design Review만 승인한다.

본 승인은 Production Canonical Write,
Production Pilot, Rules 변경 또는 Deployment 승인이 아니다.

**PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE**
**MIGRATION AUTHORIZATION = NOT ACTIVE**
**CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE**
**PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE**

**승인자:** 강민균
**상태:** APPROVED