// GENERATED from shared/measurement-registry/types.ts. Do not edit.
export type ValidationStatus =
  | 'DRAFT'
  | 'CONTENT_REVIEW_REQUIRED'
  | 'COGNITIVE_TEST_REQUIRED'
  | 'PILOT_CANDIDATE'
  | 'PILOT_ACTIVE'
  | 'REVISE_AND_RETEST'
  | 'RESEARCH_EXTENSION'
  | 'VALIDATION_ANCHOR'
  | 'OPERATIONAL_ONLY'
  | 'APPROVED_CORE'
  | 'HOLD'
  | 'REMOVED'

export type HigherMeans =
  | 'BETTER'
  | 'WORSE'
  | 'GREATER_LOAD'
  | 'NON_MONOTONIC'
  | 'NOT_SCORED'

export interface ConstructRegistryEntry {
  constructId: string
  canonicalName: string
  canonicalNameKo: string
  definition: string
  domain: string
  dataRole: string
  medicalDiagnosticUse: false
  operationalStatus: string
  validationStatus: ValidationStatus
  evidenceStatus: string
  frameworkVersion: string
}

export interface QuestionRegistryEntry {
  questionId: string
  fieldName: string
  constructId: string
  domain: string
  wordingKo: string
  wordingEn: string
  helperTextKo?: string
  helperTextEn?: string
  responseType: string
  min?: number
  max?: number
  step?: number
  anchors?: readonly unknown[]
  higherMeans: HigherMeans
  recallPeriod: string
  scoreInput: false
  scoreCandidate: boolean
  predictionFeature: boolean
  validationAnchor: boolean
  operationalEvent: boolean
  skipLogic?: readonly unknown[]
  requiredForSubmission: boolean
  requiredForScore: false
  missingCodes: readonly string[]
  privacyClass: string
  actorVisible: boolean
  teamChiuVisible: boolean
  productionVisible: false
  dashboardComponent?: string
  calculationVersion: string
  questionnaireVersion: string
  validationStatus: ValidationStatus
  evidenceStatus: string
  legacyAliases: readonly string[]
}

export interface MissingCodeEntry {
  code: string
  labelKo: string
  labelEn: string
  actorSelectable: boolean
  systemGenerated: boolean
  countsAsValidResponse: false
}

export interface TraceabilityEntry {
  constructId: string
  questionId: string
  fieldName: string
  wordingVersion: string
  responseScale: string
  missingRule: string
  calculationRule: string
  dashboardRule: string
  validationStudy: string
  analysisVariable: string
  publicationOutput: string
  appComponent: string
  implementationTest: string
}

export type VersionDomain =
  | 'FRAMEWORK'
  | 'ITEM_MANUAL'
  | 'MASTER_REGISTRY'
  | 'MORNING_QUESTIONNAIRE'
  | 'EXPOSURE_QUESTIONNAIRE'
  | 'BODY_REGION_DICTIONARY'
  | 'INTERVENTION_DICTIONARY'
  | 'OUTCOME_QUESTIONNAIRE'
  | 'CALCULATION'
  | 'DASHBOARD'
  | 'VALIDATION_PROTOCOL'
  | 'PREDICTION_MODEL'
  | 'CONSENT'

export interface VersionRegistryEntry {
  domain: VersionDomain
  version: string
  status: string
  runtimeAuthorized: boolean
}

export interface AccessMatrixEntry {
  role: 'ACTOR' | 'TEAM_CHIU_STAFF' | 'TEAM_CHIU_LEAD' | 'RESEARCHER' | 'SYSTEM_SERVICE' | 'PRODUCTION'
  scope: string
  ownRawResponses: boolean
  ownTrend: boolean
  ownSupportRequest: boolean
  assignedProjectIndividualData: boolean
  pseudonymizedResearchData: boolean
  approvedDerivedData: boolean
  auditData: boolean
  crossUserAccess: boolean
  individualMeasurementAccess: boolean
  conditions: string
}

export type LegacyAliasClassification =
  | 'KEEP_AS_IS'
  | 'KEEP_AND_WRAP'
  | 'RENAME_SAFE'
  | 'MIGRATE_WITH_REVIEW'
  | 'DO_NOT_MIGRATE'
  | 'DEPRECATE_LATER'
  | 'UNKNOWN'

export interface LegacyAliasEntry {
  legacyField: string
  canonicalCandidate: string | null
  classification: LegacyAliasClassification
  automaticMigrationAuthorized: false
  rationale: string
}

export interface MasterRegistryMetadata {
  registryId: 'AMR-001'
  masterRegistryVersion: 'AMR-1.0-DRAFT'
  frameworkVersion: 'AMSF-1.0'
  itemManualVersion: 'AISM-1.0'
  morningQuestionnaireVersion: 'ASDC-Q-0.1'
  exposureQuestionnaireVersion: 'APEX-Q-0.1'
  interventionDictionaryVersion: 'ATCI-DICT-0.1'
  calculationVersion: 'ACALC-0.3'
  validationProtocolVersion: 'AVPP-1.0'
  traceabilityVersion: 'ATM-0.2'
  registryStatus: 'DEVELOPMENT_MASTER_DRAFT'
  compositeAuthorized: false
  predictionAuthorized: false
  productionIndividualAccessAuthorized: false
  runtimeMigrationAuthorized: false
}

export interface MasterRegistry {
  metadata: MasterRegistryMetadata
  versions: readonly VersionRegistryEntry[]
  constructs: readonly ConstructRegistryEntry[]
  questions: readonly QuestionRegistryEntry[]
  missingCodes: readonly MissingCodeEntry[]
  accessMatrix: readonly AccessMatrixEntry[]
  legacyAliases: readonly LegacyAliasEntry[]
  traceability: readonly TraceabilityEntry[]
  canonicalOutputs: readonly string[]
}
