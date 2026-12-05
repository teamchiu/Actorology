# Actorlogy Independent Support Request Event Contract v1.3.0

- Document ID: `SUPPORT-REQUEST-EVENT-CONTRACT`
- Version: `1.3.0`
- Status: `AUTHORITATIVE_CONTRACT_ACTIVE`
- Effective date: `2026-07-24`
- Implementation scope: `CONTRACT_AND_SYNTHETIC_TESTS`
- Real actor rollout authorized: `NO`

## Contract principle

Support Request는 Daily Measurement 및 PCI와 독립적인 운영 Event다. Required Core가 미완료여도
배우는 지원 요청을 전송할 수 있어야 한다. Support Event는 PCI 입력·Driver·Threshold 또는
Staff Shadow composite로 계산하지 않는다.

## Required state separation

| State | Meaning |
| --- | --- |
| `daily_check_draft` | Daily Core 작성 중인 로컬 또는 서버 Draft |
| `daily_check_incomplete` | Required Core가 미완료이며 정상 Daily 제출이 아님 |
| `daily_check_submitted` | Required Core와 Version 검증 후 서버가 확인한 Daily Record |
| `support_event_submitted` | Daily Check 상태와 독립적으로 서버가 확인한 Support Event |

`daily_check_incomplete`를 `daily_check_submitted`로 표시해서는 안 되며,
`support_event_submitted`를 Daily Check 완료로 해석해서도 안 된다.

## Minimum event contract

- `event_id`
- `actor_id`
- `project_id`
- `operational_day_id`
- `source_check_id` — nullable
- `request_types` — `none` 제외, 하나 이상
- `preferred_check_time` — nullable
- `created_at`
- `status`
- `record_version`

상태는 최소 `pending`, `assigned`, `checked`, `cancelled`, `closed`를 구분한다.

## Submission and integrity

- Daily Check와 Support Event는 전송, 실패, 재시도와 서버 확인을 독립적으로 추적한다.
- 서버 확인 전 `support_event_submitted`로 표시하지 않는다.
- 중복방지와 권한검증은 서버 계약으로 정의한다.
- Submitted Event를 직접 덮어쓰지 않고 Amendment와 Audit Log를 사용한다.
- Client가 제공한 Actor/Project ID만으로 권한을 승인하지 않는다.

## Access and privacy

- Actor는 본인의 Event만 접근한다.
- Staff는 승인된 Project의 Event만 접근한다.
- Production의 개인 Support Event 접근은 0%다.
- Actor 간 접근과 Project 간 접근은 0%다.
- Comment, Body Map, 민감 원문과 Token을 일반 Analytics, Session Replay 또는 오류로그에 남기지 않는다.

## Non-authorizations

이 계약은 앱·Firebase·Database 변경, 실제 배우 데이터, PCI 계산, Prediction, Injury Probability,
Fit-to-shoot, Actor Ranking 또는 Production Individual Score를 승인하지 않는다.
