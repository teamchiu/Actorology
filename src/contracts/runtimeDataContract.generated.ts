// GENERATED from shared/runtime-data-contract/canonical-runtime-data-contract.v0.1.schema.json. Do not edit.
// Registry reference: AMR-1.0-DRAFT. Type-only adapter; no runtime integration.

export type RuntimeContractVersion = "ARDC-0.1-DRAFT"
export type RuntimeRegistryVersion = "AMR-1.0-DRAFT"
export type RuntimeQuestionId = "ASDC-SLP-01" | "ASDC-SLP-02" | "ASDC-FAT-01" | "ASDC-PHY-01" | "ASDC-PSY-01" | "ASDC-GLB-01" | "ASDC-SUP-01" | "ASDC-PHY-02" | "ASDC-SUP-02" | "ASDC-SUP-03" | "APEX-LOAD-01"
export type RuntimeFieldName = "sleep_duration_min" | "sleep_quality" | "fatigue_current" | "physical_discomfort_current" | "shooting_related_burden" | "global_condition_anchor" | "support_request_status" | "body_region_events" | "preferred_support_timing" | "support_request_note" | "perceived_production_load"
export type RuntimeMissingCode = "NA_NOT_APPLICABLE" | "NS_NOT_SCHEDULED" | "DK_DONT_KNOW" | "RC_CANNOT_RECALL" | "DC_DECLINED" | "BS_BUSY_SHOOTING" | "NT_NO_PRIVATE_TIME" | "AL_ALERT_NOT_SEEN" | "TE_TECHNICAL_ERROR" | "EW_EXPIRED_WINDOW" | "PD_PRODUCTION_DAY_CHANGED" | "SL_NO_MAIN_SLEEP" | "OT_OTHER" | "UK_UNKNOWN"

export type AnsweredResponse = Readonly<{
  questionId: RuntimeQuestionId
  fieldName: RuntimeFieldName
  responseState: 'ANSWERED'
  value: number | string
}>

export type MissingResponse = Readonly<{
  questionId: RuntimeQuestionId
  fieldName: RuntimeFieldName
  responseState: 'MISSING'
  missingCode: RuntimeMissingCode
}>

export type RuntimeResponse = AnsweredResponse | MissingResponse

export type BodyRegionEventDraft = Readonly<{
  kind: 'BODY_REGION_EVENT_DRAFT'
  eventId: string
  questionId: 'ASDC-PHY-02'
  fieldName: 'body_region_events'
  bodyRegionDictionaryVersion: 'ABR-DICT-0.1'
} & (
  | { responseState: 'ANSWERED'; regionCode: string; laterality: 'LEFT' | 'RIGHT' | 'MIDLINE' | 'NOT_APPLICABLE' | 'UNSPECIFIED' }
  | { responseState: 'MISSING'; missingCode: RuntimeMissingCode }
)>

export type ClientSubmission = Readonly<{
  kind: 'CLIENT_SUBMISSION'
  contractVersion: RuntimeContractVersion
  registryVersion: RuntimeRegistryVersion
  submissionId: string
  requestedProjectId: string
  questionnaireVersion: 'ASDC-Q-0.1' | 'APEX-Q-0.1'
  clientSubmittedAt: string
  responses: readonly RuntimeResponse[]
  bodyRegionEvents?: readonly BodyRegionEventDraft[]
}>

export type DirectSupportRequestDraft = Readonly<{
  kind: 'DIRECT_SUPPORT_REQUEST_DRAFT'
  contractVersion: RuntimeContractVersion
  registryVersion: RuntimeRegistryVersion
  eventId: string
  requestedProjectId: string
  operationalDayId: string
  sourceSubmissionId: string | null
  clientCreatedAt: string
  responses: readonly RuntimeResponse[]
}>

export type ServerRecord = Readonly<{
  kind: 'SERVER_RECORD'
  contractVersion: RuntimeContractVersion
  registryVersion: RuntimeRegistryVersion
  recordId: string
  actorId: string
  projectId: string
  identitySource: 'FIREBASE_AUTH'
  membershipVerified: true
  consentVerified: true
  receivedAt: string
  clientPayload: ClientSubmission | DirectSupportRequestDraft
}>
