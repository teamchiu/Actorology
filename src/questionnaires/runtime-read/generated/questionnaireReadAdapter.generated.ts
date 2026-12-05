// GENERATED from shared/runtime-read-adapter/runtime-read-adapter.v0.1.json. Do not edit.
// ARRA-001 ARRA-0.1-DRAFT; type-only; runtime import/render and Firebase read/write unauthorized.

export type ReadAdapterId = "ARRA-001"
export type ReadAdapterVersion = "ARRA-0.1-DRAFT"
export type ReadAdapterLocale = "ko" | "en"
export type ReadAdapterQuestionnaireVersion = "ASDC-Q-0.1" | "APEX-Q-0.1"
export type ReadAdapterCompletionState = "NOT_STARTED" | "IN_PROGRESS" | "READY_FOR_SUBMISSION" | "BLOCKED_BY_REQUIRED_RESPONSE" | "COMPLETED_LOCALLY_NOT_SUBMITTED"
export type ReadAdapterErrorCode = "UNSUPPORTED_LOCALE" | "QUESTIONNAIRE_NOT_FOUND" | "QUESTION_FIELD_MISMATCH" | "UNKNOWN_QUESTION" | "UNKNOWN_FIELD" | "INVALID_LOCAL_RESPONSE" | "LOCALIZATION_MISSING" | "SYSTEM_MISSING_EXPOSED" | "BODY_REGION_DICTIONARY_UNAVAILABLE" | "BODY_REGION_CONTROL_ENABLED" | "PRODUCTION_VISIBILITY_VIOLATION" | "SCORE_HOOK_DETECTED" | "PREDICTION_HOOK_DETECTED" | "FOCUS_ORDER_INVALID" | "CONTROL_CONTRACT_MISMATCH" | "FROZEN_SOURCE_VERSION_MISMATCH"
export type ReadAdapterAuthorization = Readonly<{ runtimeImportAuthorized: false; runtimeRenderAuthorized: false; firebaseReadAuthorized: false; firebaseWriteAuthorized: false; submissionAuthorized: false; productionDeploymentAuthorized: false }>
