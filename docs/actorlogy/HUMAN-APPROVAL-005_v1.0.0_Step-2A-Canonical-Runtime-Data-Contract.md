# HUMAN-APPROVAL-005 v1.0.0

## Actorlogy Step 2A — Canonical Runtime Data Contract Authorization

**승인자:** 강민균
**역할:** TEAM CHIU 대표 / Actorlogy Product Owner
**승인일:** 2026-08-04 KST
**상태:** ACTIVE
**적용단계:** Step 2A — Canonical Runtime Data Contract
**선행조건:** Step 1 Accepted and Governance-Complete

## 1. 승인 목적

Actorlogy Master Registry를 기반으로 실제 Runtime에 장기적으로 적용할
Canonical Data Contract를 설계한다.

이번 단계는 Transport-neutral Schema, Type, Validator, Synthetic Fixture,
문서 및 생성 Adapter를 만드는 단계다.

실제 Actor UI, Firestore Write Path, Functions Endpoint 또는 기존 Record는
변경하지 않는다.

## 2. 승인된 작업

- Step 2A Local Branch 생성
- Canonical Runtime Data Contract Source 생성
- JSON Schema 2020-12 또는 OpenAPI 3.1 호환 Schema 생성
- Client Submission Contract 생성
- Server-owned Record Contract 생성
- Response State와 Missingness Contract 생성
- Body Region Event Draft Contract 생성
- Direct Support Request Draft Event Contract 생성
- Server Authority 및 Client Writable Matrix 생성
- Contract Validator 생성
- Synthetic Valid·Invalid Fixture 생성
- Client·Functions Generated Type-only Adapter 생성
- Contract Documentation 생성
- Contract Drift 검사
- Registry Reference 검사
- Lint, Unit Test, Frontend Build, Functions Build
- 승인범위 내 Local Commit
- spec-manifest.json 추적성 갱신

## 3. 승인된 파일범위

- shared/runtime-data-contract/**
- src/contracts/**
- functions/src/contracts/**
- src/__tests__의 Contract 관련 신규 Test
- scripts/runtime-contract-*.mjs
- docs/actorlogy/runtime-contract/**
- artifacts/runtime-contract/**
- package.json의 Contract 전용 Script
- docs/actorlogy/spec-manifest.json
- AGENTS.override.md
- docs/actorlogy/CODEX_HANDOFF.md
- 본 승인문서

## 4. 금지되는 작업

- Actor Daily Check Runtime UI 변경
- Staff Dashboard Runtime 변경
- 기존 Runtime Component에서 신규 Contract Import
- Firestore Collection 또는 Document Shape 변경
- Firestore Rules 변경
- Storage Rules 변경
- Cloud Functions Endpoint 동작 변경
- 기존 Check-in Write Contract 변경
- 기존 Record Migration 또는 Backfill
- 신규 Contract를 Production Allowlist로 활성화
- Direct Support Request Runtime 구현
- Production Exposure Runtime 구현
- Intervention, Outcome, Follow-up Runtime 구현
- Trend, Composite, Risk, Prediction 개발
- Actor PIN 재도입
- Firebase Deploy
- Push, Pull Request, Merge
- Production 또는 실제 사용자 데이터 접근
- Backend 변경

## 5. Contract 안전원칙

- Client Payload는 actorId, role, email, consentAccepted, server timestamp를
  권위값으로 전송할 수 없다.
- Actor Identity는 Firebase Authentication에서 Server가 결정한다.
- Project Membership과 Service Consent는 Server가 검증한다.
- Client Value와 Missing Code는 동시에 존재할 수 없다.
- Missing은 0, NO 또는 정상응답으로 변환하지 않는다.
- 모든 Question과 Field는 AMR-1.0-DRAFT Registry와 연결한다.
- score, readiness, risk, status color, prediction 필드를 허용하지 않는다.
- Support Request는 점수와 독립된 Operational Event로 유지한다.
- Production 개인 접근권한은 부여하지 않는다.
- 모든 Schema는 additionalProperties를 기본적으로 거부한다.
- 실제 의료진단·치료·촬영 적합성 의미를 생성하지 않는다.

## 6. 완료조건

1. 단일 Authoritative Runtime Contract Source
2. Registry AMR-1.0-DRAFT 참조
3. JSON Schema 또는 동등한 명시적 Schema
4. Client Submission과 Server Record 분리
5. Actor Identity Server-owned
6. Server Timestamp Server-owned
7. Explicit Missingness Union
8. Value와 Missing Code 동시사용 금지
9. Question·Field Pair Registry 일치
10. Response Type·범위 검증
11. Unknown Field 거부
12. Additional Property 거부
13. Score·Risk·Readiness·Prediction 필드 거부
14. Support Request 독립성 유지
15. Synthetic Valid Fixture PASS
16. Synthetic Invalid Fixture 전부 거부
17. Adapter Drift PASS
18. Registry Drift PASS
19. Unit Test PASS
20. Lint PASS
21. Frontend Build PASS
22. Functions Build PASS
23. Runtime UI·Endpoint·Firestore 변경 없음
24. Migration·Deploy·Push·Production 접근 없음
25. Manifest SHA-256 전체 PASS

## 7. 승인 선언

나는 Actorlogy Product Owner로서 위 범위의 Step 2A Canonical Runtime
Data Contract 구현을 승인한다.

본 승인은 Schema와 정적 Contract에 한정되며 Runtime 연결 또는 데이터
Migration을 승인하지 않는다.

**승인자:** 강민균
**상태:** APPROVED