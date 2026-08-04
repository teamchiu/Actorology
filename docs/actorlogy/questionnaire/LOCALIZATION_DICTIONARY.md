# Localization Dictionary

> **Development Questionnaire Draft.** Runtime render: **NO**. Runtime read/write: **NO**. Firestore integration: **NO**. Body Region answered input: **BLOCKED**. Production individual access: **PROHIBITED**. Composite, risk, and prediction use: **NO**. No real-user data may be used. Runtime import cannot begin before separately authorized Step 2C, and write-path work cannot begin before separately authorized Step 2D.

- Definition: `AQD-001` / `AQD-0.1-DRAFT`
- Master Registry: `AMR-001` / `AMR-1.0-DRAFT`
- Runtime contract: `ACRDC-001` / `ACRDC-0.1-DRAFT`
- Morning questionnaire: `ASDC-Q-0.1`
- Exposure questionnaire: `APEX-Q-0.1`

| Key | Korean | English |
| --- | --- | --- |
| `question.ASDC-SLP-01.wording` | 가장 최근의 주 수면에서 실제로 잠든 시간은 총 몇 분이었나요? | How many minutes did you actually sleep during your most recent main sleep? |
| `question.ASDC-SLP-01.helper` | 시간과 분을 합산한 분 단위로 기록합니다. | Record the combined hours and minutes as total minutes. |
| `question.ASDC-SLP-02.wording` | 가장 최근의 주 수면의 질은 전반적으로 어떠했나요? | Overall, how was the quality of your most recent main sleep? |
| `question.ASDC-SLP-02.helper` | 최근 주 수면에 대한 주관적인 느낌을 선택해 주세요. | Choose the response that best reflects your most recent main sleep. |
| `question.ASDC-FAT-01.wording` | 지금 느끼는 전반적인 피로는 어느 정도인가요? | How much overall fatigue do you feel right now? |
| `question.ASDC-FAT-01.helper` | 현재 느끼는 피로의 정도를 선택해 주세요. | Choose the level that best reflects your current fatigue. |
| `question.ASDC-PHY-01.wording` | 지금 몸의 불편감은 어느 정도인가요? | How much physical discomfort do you feel right now? |
| `question.ASDC-PHY-01.helper` | 진단이나 부상 여부가 아니라 현재 느끼는 불편감을 묻습니다. | This asks about current discomfort, not a diagnosis or injury status. |
| `question.ASDC-PSY-01.wording` | 지금 오늘의 촬영을 생각했을 때, 느끼는 부담은 어느 정도인가요? | Considering today's shooting, how much burden do you feel right now? |
| `question.ASDC-PSY-01.helper` | 정신건강 선별이나 진단을 위한 질문이 아닙니다. | This is not a mental-health screening or diagnostic item. |
| `question.ASDC-GLB-01.wording` | 지금 전반적인 컨디션은 어느 정도인가요? | How would you rate your overall condition right now? |
| `question.ASDC-GLB-01.helper` | 촬영 가능 여부나 준비도를 묻는 질문이 아닙니다. | This does not ask about shooting eligibility or readiness. |
| `question.ASDC-SUP-01.wording` | 오늘 TEAM CHIU의 확인이나 지원을 원하나요? | Would you like TEAM CHIU to check in or provide support today? |
| `question.ASDC-SUP-01.helper` | 지원이 필요하지 않거나 확실하지 않은 경우에도 그대로 선택할 수 있습니다. | You can choose No or Unsure without affecting other answers. |
| `question.ASDC-PHY-02.wording` | 확인받고 싶은 신체 부위가 있나요? | Are there body regions you would like checked? |
| `question.ASDC-PHY-02.helper` | 공식 신체 부위 사전이 준비될 때까지 부위 선택은 사용할 수 없습니다. | Body-region selection remains unavailable until the approved dictionary is published. |
| `question.ASDC-SUP-02.wording` | 언제 확인받거나 지원받는 것이 좋나요? | When would you prefer to be checked or supported? |
| `question.ASDC-SUP-02.helper` | 원하는 확인 시점을 선택하거나 잘 모르겠음을 선택할 수 있습니다. | Choose a preferred time or use an allowed missing option when needed. |
| `question.ASDC-SUP-03.wording` | 추가로 전달하고 싶은 내용이 있나요? | Is there anything else you would like to share? |
| `question.ASDC-SUP-03.helper` | 선택 입력이며 최대 500자입니다. | Optional, up to 500 characters. |
| `question.APEX-LOAD-01.wording` | 해당 촬영일 전체를 기준으로 느낀 촬영 부하는 어느 정도였나요? | Across the entire production day, how much production load did you perceive? |
| `question.APEX-LOAD-01.helper` | 시간과 곱하지 않으며 단일 인지 부하 응답으로만 기록합니다. | Record only the perceived load response; do not multiply it by duration. |
| `section.SLEEP.title` | 수면 | Sleep |
| `section.CURRENT_STATE.title` | 현재 상태 | Current state |
| `section.SHOOTING_CONTEXT.title` | 촬영 맥락 | Shooting context |
| `section.SUPPORT.title` | 지원 요청 | Support request |
| `section.OPTIONAL_DETAILS.title` | 선택 상세 | Optional details |
| `section.EXPOSURE_CONTEXT.title` | 촬영일 부하 초안 | Production-day load draft |
| `missing.NA_NOT_APPLICABLE.label` | 해당 없음 | Not applicable |
| `missing.NS_NOT_SCHEDULED.label` | 일정 없음 | Not scheduled |
| `missing.DK_DONT_KNOW.label` | 잘 모르겠음 | Do not know |
| `missing.RC_CANNOT_RECALL.label` | 기억나지 않음 | Cannot recall |
| `missing.DC_DECLINED.label` | 응답하지 않음 | Declined |
| `missing.BS_BUSY_SHOOTING.label` | 촬영 중이라 응답 어려움 | Busy shooting |
| `missing.NT_NO_PRIVATE_TIME.label` | 개인적으로 응답할 시간 없음 | No private time |
| `missing.AL_ALERT_NOT_SEEN.label` | 알림을 보지 못함 | Alert not seen |
| `missing.TE_TECHNICAL_ERROR.label` | 기술 오류 | Technical error |
| `missing.EW_EXPIRED_WINDOW.label` | 응답 시간 만료 | Expired window |
| `missing.PD_PRODUCTION_DAY_CHANGED.label` | 촬영일 변경 | Production day changed |
| `missing.SL_NO_MAIN_SLEEP.label` | 주 수면 없음 | No main sleep |
| `missing.OT_OTHER.label` | 기타 | Other |
| `missing.UK_UNKNOWN.label` | 알 수 없음 | Unknown |
| `option.YES.label` | 예 | Yes |
| `option.NO.label` | 아니요 | No |
| `option.UNSURE.label` | 잘 모르겠어요 | Unsure |
| `option.AS_SOON_AS_POSSIBLE.label` | 가능한 한 빨리 | As soon as possible |
| `option.DURING_BREAK.label` | 휴식 시간 | During a break |
| `option.AFTER_SHOOT.label` | 촬영 후 | After the shoot |
| `option.DISCUSS_WITH_STAFF.label` | TEAM CHIU와 상의 | Discuss with TEAM CHIU |
| `validation.REQUIRED_RESPONSE_MISSING` | 필수 응답을 확인해 주세요. | Review the required response. |
| `validation.VALUE_OUT_OF_RANGE` | 허용된 범위 안의 값을 선택해 주세요. | Choose a value within the allowed range. |
| `validation.VALUE_TYPE_INVALID` | 허용된 형식의 응답을 선택해 주세요. | Choose a response in the allowed format. |
| `validation.QUESTION_FIELD_MISMATCH` | 질문과 응답 항목이 일치하지 않습니다. | The question and response field do not match. |
| `validation.MISSING_CODE_NOT_ALLOWED` | 이 질문에서 사용할 수 없는 미응답 사유입니다. | That missing-response reason is not allowed for this question. |
| `validation.ANSWERED_AND_MISSING_CONFLICT` | 응답 값과 미응답 사유 중 하나만 선택해 주세요. | Choose either an answer or a missing-response reason, not both. |
| `validation.UNKNOWN_QUESTION` | 등록되지 않은 질문입니다. | This question is not registered. |
| `validation.UNKNOWN_FIELD` | 등록되지 않은 응답 항목입니다. | This response field is not registered. |
| `validation.BODY_REGION_DICTIONARY_UNAVAILABLE` | 공식 신체 부위 사전이 준비될 때까지 부위 선택을 사용할 수 없습니다. | Body-region selection is unavailable until the approved dictionary is published. |
| `validation.TEXT_TOO_LONG` | 입력 가능한 글자 수를 초과했습니다. | The text exceeds the allowed length. |
| `validation.UNSUPPORTED_VISIBILITY_RULE` | 승인되지 않은 표시 조건입니다. | This visibility rule is not authorized. |
| `validation.LOCALIZATION_MISSING` | 표시 문구를 불러올 수 없습니다. | The presentation copy is unavailable. |
| `notice.privacy` | 응답은 배우 본인과 권한이 확인된 TEAM CHIU 범위에서만 다루며 Production에는 개인 응답을 제공하지 않습니다. | Responses are limited to the actor and authorized TEAM CHIU scope; individual responses are not provided to Production. |
| `notice.support` | 지원 요청은 다른 응답이나 점수와 관계없이 직접 선택할 수 있습니다. | You can request support directly, independently of other responses or any score. |
| `notice.bodyRegionBlocked` | 공식 신체 부위 사전이 준비 중이므로 현재 부위 선택은 차단되어 있습니다. | Body-region selection is blocked while the approved dictionary is pending. |
| `notice.completion` | 로컬 응답 준비 상태는 저장 또는 서버 접수를 의미하지 않습니다. | Local response readiness does not mean saved, submitted, or accepted by a server. |
| `completion.NOT_STARTED` | 아직 시작하지 않음 | Not started |
| `completion.IN_PROGRESS` | 응답 작성 중 | In progress |
| `completion.READY_FOR_SUBMISSION` | 제출 준비됨 | Ready for submission |
| `completion.BLOCKED_BY_REQUIRED_RESPONSE` | 필수 응답 확인 필요 | Blocked by a required response |
| `completion.COMPLETED_LOCALLY_NOT_SUBMITTED` | 로컬 작성 완료·미제출 | Completed locally, not submitted |

Korean and English are both required and non-empty. Cross-language fallback is not authorized. Copy is non-diagnostic and does not express readiness, risk, recovery, prediction, or shooting eligibility.
