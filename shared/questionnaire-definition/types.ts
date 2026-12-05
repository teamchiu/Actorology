export type QuestionnaireDefinitionId = 'AQD-001'
export type QuestionnaireDefinitionVersion = 'AQD-0.1-DRAFT'
export type QuestionnaireVersion = 'ASDC-Q-0.1' | 'APEX-Q-0.1'
export type Locale = 'ko' | 'en'

export type SubmissionRequirement =
  | 'REQUIRED_FOR_SUBMISSION'
  | 'OPTIONAL'
  | 'OPERATIONAL_OPTIONAL'
  | 'BLOCKED_PENDING_DICTIONARY'
  | 'DRAFT_NOT_RUNTIME_AUTHORIZED'

export type ControlType =
  | 'INTEGER_STEPPER'
  | 'ORDINAL_SINGLE_SELECT'
  | 'NUMERIC_RATING'
  | 'ENUM_SINGLE_SELECT'
  | 'OPTIONAL_TEXTAREA'
  | 'BODY_REGION_SELECTOR'
  | 'READ_ONLY_NOTICE'

export type CompletionState =
  | 'NOT_STARTED'
  | 'IN_PROGRESS'
  | 'READY_FOR_SUBMISSION'
  | 'BLOCKED_BY_REQUIRED_RESPONSE'
  | 'COMPLETED_LOCALLY_NOT_SUBMITTED'

export interface AccessibilityDefinition {
  readonly definitionType: 'AccessibilityDefinition'
  readonly screenReaderLabelKey: string
  readonly screenReaderHelpKey: string
  readonly focusOrder: number
  readonly keyboardSupported: true
  readonly touchTargetMinimum: number
  readonly errorAnnouncementMode: 'ASSERTIVE' | 'POLITE'
  readonly requiredStateAnnouncement: string
  readonly missingStateAnnouncement: string
  readonly colorOnlyStateAllowed: false
}

export interface QuestionPresentationDefinition {
  readonly definitionType: 'QuestionPresentationDefinition'
  readonly questionId: string
  readonly fieldName: string
  readonly constructId: string
  readonly questionnaireVersion: QuestionnaireVersion
  readonly sectionId: string
  readonly displayOrder: number
  readonly submissionRequirement: SubmissionRequirement
  readonly presentationStatus: string
  readonly controlId: string
  readonly controlType: ControlType
  readonly responseContractReference: string
  readonly localizationKey: string
  readonly helperTextKey: string
  readonly missingOptionKeys: readonly string[]
  readonly visibilityRule: string
  readonly runtimeControlEnabled: false
  readonly answeredResponseAuthorized: boolean
  readonly missingResponseAuthorized: boolean
  readonly productionVisible: false
  readonly scoreInput: false
  readonly predictionFeature: false
  readonly requiredForSubmission: boolean
  readonly requiredForScore: false
  readonly evidenceLabel: 'REQUIRES VALIDATION'
  readonly evidenceStatus: string
  readonly accessibility: AccessibilityDefinition
}

export interface QuestionnaireDefinitionSource {
  readonly metadata: Record<string, unknown>
  readonly morningQuestionnaire: { readonly questionnaireVersion: 'ASDC-Q-0.1'; readonly questions: readonly QuestionPresentationDefinition[] }
  readonly exposureQuestionnaire: { readonly questionnaireVersion: 'APEX-Q-0.1'; readonly questions: readonly QuestionPresentationDefinition[] }
  readonly controls: readonly Record<string, unknown>[]
  readonly localization: { readonly requiredLocales: readonly Locale[]; readonly entries: readonly Record<string, unknown>[] }
  readonly missingOptions: readonly Record<string, unknown>[]
  readonly visibilityRules: readonly Record<string, unknown>[]
  readonly completion: { readonly allowedStates: readonly CompletionState[] }
}
