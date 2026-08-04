<!-- ACTORLOGY_V1_2_RULES_START -->

# Actorlogy v1.3 공식 작업 규칙

Actorlogy 관련 작업 전에는 반드시 다음을 먼저 읽는다.

1. `AGENTS.override.md`
2. `docs/actorlogy/HUMAN-APPROVAL-001_v1.3.0_Governance-Activation.md`
3. `docs/actorlogy/OWNER-DECISION-001_PCI-and-Prediction-Product-Direction_v1.0.0.md`
4. `docs/actorlogy/spec-manifest.json`
5. `docs/actorlogy/CODEX_HANDOFF.md`
6. `spec-manifest.json`의 `implementation_allowlist` 문서

권위 원칙:

- `HUMAN-APPROVAL-001`과 `OWNER-DECISION-001`을 제품방향과 v1.3 문서 거버넌스에서 우선한다.
- PCI는 승인된 `AUTHORITATIVE_PRODUCT_DIRECTION`이다.
- `PCI-PROVISIONAL-EQUAL-v1.0`과 모든 PCI 계산식은 `RESEARCH_CANDIDATE`다.
- 실제 배우 PCI, Actor-facing PCI와 Production 개인점수는 승인되지 않았다.
- Support Request는 Daily Check 및 PCI와 독립적인 공식 Event다.
- `daily_check_incomplete`와 `support_event_submitted`를 분리한다.
- Intervention and Outcome은 공식 `AUTHORITATIVE_CONTRACT`다.
- Prediction은 R&D 문서화만 승인한다.
- 실제 Prediction Model, 모델학습과 Actor-facing Prediction은 금지한다.
- Injury Probability와 Fit-to-shoot는 금지한다.
- Actor Ranking과 배우 간 비교는 금지한다.
- v1.2 Safety, Privacy와 Access Gate는 그대로 유지한다.

구현 권한 원칙:

- `RESEARCH_CANDIDATE`는 `implementation_allowlist`와 분리한다.
- `AUTHORITATIVE_PRODUCT_DIRECTION`은 그 자체로 앱 구현 또는 실제 데이터 사용 권한이 아니다.
- `AUTHORITATIVE_PROVISIONAL`은 명시된 Synthetic 문서·계약 검증 범위 밖의 구현 권한이 아니다.
- `LEGACY`, `SUPERSEDED`, `REJECTED`, `docs/archive`, `vFinal`, `Frozen`, Supabase 기반 과거 문서는 구현 근거로 사용하지 않는다.

작업 원칙:

- 기존 앱을 전면 재작성하지 않는다.
- 기존 미완료 작업과 로컬 변경을 덮어쓰지 않는다.
- Firebase Authentication을 유지한다.
- Supabase로 변경하지 않는다.
- 실제 배우 데이터 대신 Synthetic Data만 사용한다.
- Actor는 본인 데이터만 열람한다.
- Actor 간 열람은 0%로 유지한다.
- Project 간 열람은 0%로 유지한다.
- Production에는 개인 응답, Body Map, Comment, Priority를 제공하지 않는다.
- 진단, 치료, 부상예측, 촬영 가능성 판정 기능을 만들지 않는다.
- 검증되지 않은 건강·Recovery·Readiness 점수와 모든 Production 개인점수를 만들지 않는다.
- Human Review 전 Actor에게 OK, WATCH, FOCUS를 표시하지 않는다.
- 과거 데이터와 Legacy Field를 임의로 삭제하지 않는다.
- Submitted Record를 직접 덮어쓰지 않는다.
- 질문지, Scale, Runtime과 Report Version을 저장한다.
- 앱을 수정하기 전에 Repository Audit과 Gap Matrix를 먼저 작성한다.

<!-- ACTORLOGY_V1_2_RULES_END -->
