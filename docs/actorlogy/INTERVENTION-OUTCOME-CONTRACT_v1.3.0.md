# Actorlogy Intervention and Outcome Contract v1.3.0

- Document ID: `INTERVENTION-OUTCOME-CONTRACT`
- Version: `1.3.0`
- Status: `AUTHORITATIVE_CONTRACT_ACTIVE`
- Effective date: `2026-07-24`
- Implementation scope: `CONTRACT_AND_SYNTHETIC_TESTS`
- Real actor rollout authorized: `NO`

## Workflow

```text
support request or authorized staff shadow signal
→ pending
→ assigned
→ checked
→ support_in_progress
→ outcome_recorded
→ follow_up_required or closed
```

Support Request와 Staff Shadow Signal의 출처를 구분한다. Staff Shadow는 Human Review 전 Actor에게
확정 상태로 노출하지 않는다.

## Minimum contract

- Event, Actor, Project와 Operational Day 식별자
- Source와 source record version
- Assigned Staff와 상태 변경시각
- Support Request type과 비진단적 reason code
- 확인 및 지원 action code
- 지원 전후 불편감과 움직임 영향 원자료
- 배우가 느낀 도움 정도
- Immediate outcome
- Follow-up 필요 여부와 시각
- 다음 유효 Daily Check 연결
- Close 정보
- Record version과 Amendment lineage

## Interpretation boundary

- Assessment는 진단명이 아니다.
- Support Action은 처방 또는 치료효과 주장이 아니다.
- 지원 전후 변화는 인과효과로 표현하지 않는다.
- Workflow 결과를 PCI 계산에 포함하지 않는다.
- Outcome을 Prediction Label로 생성하거나 모델학습에 사용하지 않는다.
- Injury Probability, Fit-to-shoot와 Performance 판단을 생성하지 않는다.

## Integrity, access and privacy

- Submitted Event를 직접 덮어쓰지 않고 Amendment와 Audit Log를 사용한다.
- 원본, 변경사유, 변경자, 변경시각과 Version을 보존한다.
- Actor는 본인 Record만, Staff는 승인된 Project만 접근한다.
- Production은 개인 Intervention, Outcome, Comment, Body Map과 Priority에 접근할 수 없다.
- 미완료 Follow-up은 승인된 Staff 운영 Queue에만 표시한다.
- 민감 원문을 Analytics, Session Replay 또는 일반 오류로그에 보내지 않는다.

## Non-authorizations

이 계약은 앱·Firebase·Database 변경, 실제 배우 데이터, 실제 배우 PCI, Prediction Model,
Actor-facing Prediction, 기존 Record 재계산 또는 Migration을 승인하지 않는다.
