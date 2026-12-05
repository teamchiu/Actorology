# API Contract Candidates v1.3.0

Status: `DOCUMENTATION_ONLY_NOT_IMPLEMENTATION_AUTHORITY`

## TypeScript type candidate

```ts
type SubmissionStatus =
  | 'local_draft_saved'
  | 'submitting'
  | 'server_confirmed'
  | 'submitted'
  | 'submission_failed'
  | 'retry_pending'
  | 'conflict';

type SupportRequest =
  | 'none'
  | 'body_check'
  | 'fatigue_recovery_check'
  | 'pre_shoot_preparation'
  | 'between_scene_check'
  | 'post_shoot_recovery'
  | 'costume_footwear_support'
  | 'talk_to_staff'
  | 'other';

interface DailyCheckCandidate {
  check_id: string;
  actor_id: string;
  project_id: string;
  operational_day_id: string;
  questionnaire_version: '1.3.0-candidate.1';
  scale_version: string;
  sleep_duration_min: number | null;
  sleep_duration_status: 'reported' | 'not_available' | 'missing';
  sleep_quality: number | null;
  fatigue: number | null;
  physical_discomfort: number | null;
  burden_tension: number | null;
  support_request: SupportRequest[];
  submission_status: SubmissionStatus;
  record_version: number;
  amendment_of: string | null;
}

interface SupportRequestEventCandidate {
  event_id: string;
  source_check_id: string | null;
  actor_id: string;
  project_id: string;
  operational_day_id: string;
  request_types: Exclude<SupportRequest, 'none'>[];
  preferred_check_time: string | null;
  created_at: string;
  status: 'pending' | 'assigned' | 'checked' | 'cancelled' | 'closed';
}
```

`personal_condition_index`, `prediction_result`, `injury_probability`와 `fit_to_shoot`는 Candidate Contract에 포함하지 않는다.

## OpenAPI component candidate

```yaml
components:
  schemas:
    DailyCheckCandidate:
      type: object
      additionalProperties: false
      required:
        - check_id
        - actor_id
        - project_id
        - operational_day_id
        - questionnaire_version
        - support_request
        - submission_status
        - record_version
      properties:
        check_id: { type: string }
        actor_id: { type: string }
        project_id: { type: string }
        operational_day_id: { type: string }
        questionnaire_version:
          type: string
          enum: [1.3.0-candidate.1]
        support_request:
          type: array
          uniqueItems: true
          items: { type: string }
        submission_status:
          type: string
          enum:
            - local_draft_saved
            - submitting
            - server_confirmed
            - submitted
            - submission_failed
            - retry_pending
            - conflict
        record_version: { type: integer, minimum: 1 }
```

## Error codes

| Code | Meaning |
| --- | --- |
| `QUESTIONNAIRE_VERSION_UNSUPPORTED` | Candidate version not enabled |
| `SCALE_VERSION_MISSING` | Scale version absent |
| `REQUIRED_CORE_MISSING` | Required Daily Core absent |
| `SUPPORT_REQUEST_CONFLICT` | `none` combined with another request |
| `BODY_REGISTRY_VERSION_MISSING` | Body selection lacks Registry version |
| `ACTOR_SCOPE_DENIED` | Actor attempted cross-actor access |
| `PROJECT_SCOPE_DENIED` | Project membership invalid |
| `PRODUCTION_PRIVATE_DATA_DENIED` | Production requested individual data |
| `SUBMITTED_RECORD_IMMUTABLE` | Direct overwrite attempted |
| `AMENDMENT_SOURCE_MISSING` | Amendment lacks source record |
| `CLIENT_COMPOSITE_REJECTED` | Client supplied prohibited composite |
| `PREDICTION_FIELD_REJECTED` | Prediction field is outside product boundary |

## Submission behavior

- Daily Check와 Support Request Event는 전송 실패와 재시도를 독립적으로 추적한다.
- Server 확인 전 `submitted`로 표시하지 않는다.
- 중복은 승인된 `actor_id + project_id + operational_day_id` 계약으로 처리한다.
- Client 제공 Actor/Project ID를 권한 근거로 신뢰하지 않고 Firebase UID, Role, Membership을 서버에서 확인한다.
- Submitted Record 수정은 Amendment API로만 수행한다.

