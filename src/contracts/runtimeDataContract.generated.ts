// GENERATED from shared/runtime-data-contract/canonical-runtime-data-contract.v0.1.schema.json. Do not edit.
// ACRDC-001 ACRDC-0.1-DRAFT; Development Contract Draft; type-only; runtime read/write unauthorized.

export type RuntimeContractId = "ACRDC-001"
export type RuntimeContractVersion = "ACRDC-0.1-DRAFT"
export type RuntimeRegistryVersion = "AMR-1.0-DRAFT"
export type RuntimeQuestionId = "ASDC-SLP-01" | "ASDC-SLP-02" | "ASDC-FAT-01" | "ASDC-PHY-01" | "ASDC-PSY-01" | "ASDC-GLB-01" | "ASDC-SUP-01" | "ASDC-PHY-02" | "ASDC-SUP-02" | "ASDC-SUP-03" | "APEX-LOAD-01"
export type RuntimeFieldName = "sleep_duration_min" | "sleep_quality" | "fatigue_current" | "physical_discomfort_current" | "shooting_related_burden" | "global_condition_anchor" | "support_request_status" | "body_region_events" | "preferred_support_timing" | "support_request_note" | "perceived_production_load"
export type RuntimeMissingCode = "NA_NOT_APPLICABLE" | "NS_NOT_SCHEDULED" | "DK_DONT_KNOW" | "RC_CANNOT_RECALL" | "DC_DECLINED" | "BS_BUSY_SHOOTING" | "NT_NO_PRIVATE_TIME" | "AL_ALERT_NOT_SEEN" | "TE_TECHNICAL_ERROR" | "EW_EXPIRED_WINDOW" | "PD_PRODUCTION_DAY_CHANGED" | "SL_NO_MAIN_SLEEP" | "OT_OTHER" | "UK_UNKNOWN"
export type ApprovedBodyRegionCode = never
export type OpaqueServerId = string & { readonly __opaqueServerId: unique symbol }

export type AnsweredResponse = Readonly<{ questionId: RuntimeQuestionId; fieldName: RuntimeFieldName; responseState: 'ANSWERED'; value: number | string }>
export type MissingResponse = Readonly<{ questionId: RuntimeQuestionId; fieldName: RuntimeFieldName; responseState: 'MISSING'; missingCode: RuntimeMissingCode }>
export type RuntimeResponse = AnsweredResponse | MissingResponse

export type BodyRegionEventDraft = Readonly<{ kind: 'BODY_REGION_EVENT_DRAFT'; eventId: string; questionId: 'ASDC-PHY-02'; fieldName: 'body_region_events'; bodyRegionDictionaryVersion: 'ABR-DICT-0.1' } & (
  | { responseState: 'ANSWERED'; regionCode: ApprovedBodyRegionCode; laterality: 'LEFT' | 'RIGHT' | 'MIDLINE' | 'NOT_APPLICABLE' | 'UNSPECIFIED' }
  | { responseState: 'MISSING'; missingCode: RuntimeMissingCode }
)>

export type ClientSubmission = Readonly<{ kind: 'CLIENT_SUBMISSION'; contractId: RuntimeContractId; contractVersion: RuntimeContractVersion; registryVersion: RuntimeRegistryVersion; submissionId: string; requestedProjectId: string; productionDayKey: string; questionnaireVersion: 'ASDC-Q-0.1' | 'APEX-Q-0.1'; idempotencyKey: string; clientSubmittedAt: string; responses: readonly RuntimeResponse[]; bodyRegionEvents?: readonly BodyRegionEventDraft[] }>

export type SupportResponseDraft = Readonly<{ kind: 'SUPPORT_RESPONSE_DRAFT'; contractId: RuntimeContractId; contractVersion: RuntimeContractVersion; registryVersion: RuntimeRegistryVersion; eventId: string; requestedProjectId: string; productionDayKey: string; questionnaireVersion: 'ASDC-Q-0.1'; idempotencyKey: string; sourceSubmissionId: string | null; clientSubmittedAt: string; responses: readonly RuntimeResponse[] }>

export type ServerVerification = Readonly<{ authenticationVerified: true; actorRoleVerified: true; approvalStatusVerified: true; projectMembershipVerified: true; serviceConsentVerified: true; serviceConsentVersion: string; verificationPerformedAt: string }>

export type ServerRecord = Readonly<{ kind: 'SERVER_RECORD'; contractId: RuntimeContractId; contractVersion: RuntimeContractVersion; registryVersion: RuntimeRegistryVersion; recordId: OpaqueServerId; authenticatedActorId: OpaqueServerId; verifiedProjectId: OpaqueServerId; receivedAt: string; serverVerification: ServerVerification; clientPayload: ClientSubmission | SupportResponseDraft }>

export type StaffSupportProcessingRecord = Readonly<{ kind: 'STAFF_SUPPORT_PROCESSING_RECORD'; contractId: RuntimeContractId; contractVersion: RuntimeContractVersion; recordId: OpaqueServerId; sourceSupportEventId: OpaqueServerId; verifiedProjectId: OpaqueServerId; staffProcessingState: 'ASSIGNED' | 'ACKNOWLEDGED' | 'CONTACTED' | 'COMPLETED'; verificationPerformedAt: string }>
