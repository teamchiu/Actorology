# INTERVENTION-OUTCOME-001 v1.3.0 Candidate

Status: `CANDIDATE_REQUIRES_PRIVACY_AND_WORKFLOW_REVIEW`

## Workflow

```text
support request or staff shadow signal
→ pending
→ assigned
→ checked
→ support_in_progress
→ outcome_recorded
→ follow_up_required or closed
```

## Candidate fields

- `event_id`
- `actor_id`
- `project_id`
- `operational_day_id`
- `assigned_staff_id`
- `source`
- `support_request_types`
- `reason_codes`
- `checked_at`
- `assessment_summary`
- `support_action_codes`
- `pre_support_discomfort`
- `post_support_discomfort`
- `pre_support_movement_impact`
- `post_support_movement_impact`
- `actor_perceived_helpfulness`
- `immediate_outcome`
- `follow_up_required`
- `follow_up_at`
- `next_day_check_id`
- `closed_at`
- `closed_by`

## Candidate support codes

`check_only`, `warm_up`, `mobility`, `activation`, `recovery_routine`,
`position_change`, `rest_support`, `costume_adjustment`, `footwear_adjustment`,
`hydration_support`, `nutrition_support`, `load_discussion`,
`referral_or_escalation`, `other`.

## Safety rules

- Assessment는 진단명이 아니다.
- Support Code는 처방 또는 치료효과 주장을 의미하지 않는다.
- 지원 전후 변화는 인과효과로 표현하지 않는다.
- Actor Comment, Body Map과 Assessment를 일반 Analytics·Session Replay·오류로그에 보내지 않는다.
- Submitted Event를 덮어쓰지 않고 Amendment와 Audit Log를 사용한다.
- Production은 개인 Event와 Outcome을 볼 수 없다.
- 미완료 Follow-up은 Staff 운영 Queue에만 표시한다.

