import { readFile, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { validateRuntimeContractDocument } from './runtime-contract-lib.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const questionnaireSourcePath = path.join(root, 'shared', 'questionnaire-definition', 'questionnaire-definition.v0.1.json')
export const registrySourcePath = path.join(root, 'shared', 'measurement-registry', 'master-registry.json')
export const runtimeContractSourcePath = path.join(root, 'shared', 'runtime-data-contract', 'canonical-runtime-data-contract.v0.1.schema.json')
export const questionnaireFixtureRoot = path.join(root, 'shared', 'questionnaire-definition', 'fixtures')

const REQUIRED_VALIDATION_CODES = [
  'REQUIRED_RESPONSE_MISSING', 'VALUE_OUT_OF_RANGE', 'VALUE_TYPE_INVALID', 'QUESTION_FIELD_MISMATCH',
  'MISSING_CODE_NOT_ALLOWED', 'ANSWERED_AND_MISSING_CONFLICT', 'UNKNOWN_QUESTION', 'UNKNOWN_FIELD',
  'BODY_REGION_DICTIONARY_UNAVAILABLE', 'TEXT_TOO_LONG', 'UNSUPPORTED_VISIBILITY_RULE', 'LOCALIZATION_MISSING',
]

const REQUIRED_COMPLETION_STATES = [
  'NOT_STARTED', 'IN_PROGRESS', 'READY_FOR_SUBMISSION', 'BLOCKED_BY_REQUIRED_RESPONSE', 'COMPLETED_LOCALLY_NOT_SUBMITTED',
]

const FALSE_FLAGS = [
  'runtimeRenderAuthorized', 'runtimeReadAuthorized', 'runtimeWriteAuthorized', 'firestoreIntegrationAuthorized',
  'productionDeploymentAuthorized', 'compositeAuthorized', 'predictionAuthorized',
]

const ISSUE_PRIORITY = new Map([
  ['UNKNOWN_QUESTION', 1], ['QUESTION_FIELD_MISMATCH', 1], ['DISPLAY_ORDER_DUPLICATE', 1],
  ['FOCUS_ORDER_DUPLICATE', 1], ['LOCALIZATION_MISSING', 1], ['LOCALIZATION_EMPTY', 1],
  ['SYSTEM_MISSING_EXPOSED', 1], ['MISSING_VALID_RESPONSE_FORBIDDEN', 1], ['SUPPORT_THRESHOLD_DEPENDENCY', 0],
  ['BODY_REGION_CONTROL_ENABLED', 0], ['BODY_REGION_CODE_INVENTED', 1], ['PRODUCTION_VISIBILITY_FORBIDDEN', 1],
  ['SCORE_INPUT_FORBIDDEN', 1], ['PREDICTION_FEATURE_FORBIDDEN', 1], ['VISIBILITY_RULE_UNSUPPORTED', 1],
  ['STAFF_STATE_EXPOSED', 1], ['TOUCH_TARGET_TOO_SMALL', 1], ['SCREEN_READER_LABEL_MISSING', 1],
  ['FOCUS_ORDER_MISMATCH', 2], ['CONTROL_RANGE_MISMATCH', 2], ['CONTROL_ENUM_MISMATCH', 2],
  ['TEXT_MAX_LENGTH_MISMATCH', 2], ['RUNTIME_AUTHORIZATION_FORBIDDEN', 1],
])

export async function loadQuestionnaireSource() { return JSON.parse(await readFile(questionnaireSourcePath, 'utf8')) }
export async function loadQuestionnaireRegistry() { return JSON.parse(await readFile(registrySourcePath, 'utf8')) }
export async function loadQuestionnaireRuntimeContract() { return JSON.parse(await readFile(runtimeContractSourcePath, 'utf8')) }

function issue(code, rule, pathValue, message) { return { code, rule, path: pathValue, message } }
function unique(values) { return new Set(values).size === values.length }
function arraysEqual(a, b) { return JSON.stringify(a) === JSON.stringify(b) }
function combinedQuestions(source) { return [...(source.morningQuestionnaire?.questions ?? []), ...(source.exposureQuestionnaire?.questions ?? [])] }

function allowedValues(registryQuestion) {
  if (registryQuestion.responseType === 'ENUM' || registryQuestion.responseType === 'ENUM_CANDIDATE') return (registryQuestion.anchors ?? []).map((entry) => entry.value)
  if (registryQuestion.responseType === 'ORDINAL_1_5_CANDIDATE') return Array.from({ length: registryQuestion.max - registryQuestion.min + 1 }, (_, index) => registryQuestion.min + index)
  return []
}

function selectPrimary(issues) {
  return issues.map((entry, index) => ({ entry, index, priority: ISSUE_PRIORITY.get(entry.code) ?? 10 }))
    .sort((a, b) => a.priority - b.priority || a.index - b.index)[0]?.entry ?? null
}

function dedupeIssues(issues) {
  const seen = new Set()
  return issues.filter((entry) => {
    const key = `${entry.code}|${entry.rule}|${entry.path}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export function validateQuestionnaireDefinition(source, registry, runtimeContract) {
  const issues = []
  const metadata = source.metadata ?? {}
  const requiredMetadata = {
    definitionId: 'AQD-001', definitionVersion: 'AQD-0.1-DRAFT', registryId: 'AMR-001', registryVersion: 'AMR-1.0-DRAFT',
    runtimeContractId: 'ACRDC-001', runtimeContractVersion: 'ACRDC-0.1-DRAFT', morningQuestionnaireVersion: 'ASDC-Q-0.1',
    exposureQuestionnaireVersion: 'APEX-Q-0.1', status: 'DEVELOPMENT_QUESTIONNAIRE_DRAFT',
  }
  for (const [key, expected] of Object.entries(requiredMetadata)) {
    if (metadata[key] !== expected) issues.push(issue('METADATA_MISMATCH', 'AQD_METADATA', `$.metadata.${key}`, `${key} must be ${expected}.`))
  }
  for (const flag of FALSE_FLAGS) {
    if (metadata[flag] !== false) issues.push(issue('RUNTIME_AUTHORIZATION_FORBIDDEN', 'AUTHORIZATION_FLAGS_FALSE', `$.metadata.${flag}`, `${flag} must be false.`))
  }
  if (metadata.productionIndividualAccessAuthorized !== false || metadata.realUserDataAuthorized !== false) {
    issues.push(issue('PRODUCTION_ACCESS_FORBIDDEN', 'NO_PRODUCTION_OR_REAL_DATA', '$.metadata', 'Production individual access and real-user data must be false.'))
  }
  if (registry.metadata.registryId !== metadata.registryId || registry.metadata.masterRegistryVersion !== metadata.registryVersion) {
    issues.push(issue('REGISTRY_VERSION_MISMATCH', 'AMR_REFERENCE', '$.metadata.registryVersion', 'AMR reference drift.'))
  }
  const runtimePolicy = runtimeContract['x-actorology']
  if (runtimePolicy.contractId !== metadata.runtimeContractId || runtimePolicy.contractVersion !== metadata.runtimeContractVersion) {
    issues.push(issue('RUNTIME_CONTRACT_VERSION_MISMATCH', 'ACRDC_REFERENCE', '$.metadata.runtimeContractVersion', 'ACRDC reference drift.'))
  }

  const questions = combinedQuestions(source)
  const registryById = new Map(registry.questions.map((entry) => [entry.questionId, entry]))
  const questionIds = questions.map((entry) => entry.questionId)
  if (!unique(questionIds)) issues.push(issue('QUESTION_DUPLICATE', 'QUESTION_ID_UNIQUE', '$.questions', 'Question IDs must be unique.'))
  if (questions.length !== registry.questions.length) issues.push(issue('QUESTION_COUNT_MISMATCH', 'TRACK_ALL_AMR_QUESTIONS', '$.questions', 'All AMR questions must be tracked.'))

  const sectionIds = new Set([...(source.sections?.morning ?? []), ...(source.sections?.exposure ?? [])].map((entry) => entry.sectionId))
  const controlById = new Map((source.controls ?? []).map((entry) => [entry.controlId, entry]))
  const visibilityRules = new Set((source.visibilityRules ?? []).map((entry) => entry.ruleId))
  const localization = new Map((source.localization?.entries ?? []).map((entry) => [entry.key, entry]))
  const missingByCode = new Map((source.missingOptions ?? []).map((entry) => [entry.missingCode, entry]))

  for (const questionnaire of [source.morningQuestionnaire, source.exposureQuestionnaire]) {
    const displayOrders = questionnaire.questions.map((entry) => entry.displayOrder)
    const focusOrders = questionnaire.questions.map((entry) => entry.accessibility?.focusOrder)
    if (!unique(displayOrders)) issues.push(issue('DISPLAY_ORDER_DUPLICATE', 'DISPLAY_ORDER_UNIQUE', `$.${questionnaire.questionnaireVersion}.questions`, 'Display order must be unique.'))
    if (!unique(focusOrders)) issues.push(issue('FOCUS_ORDER_DUPLICATE', 'FOCUS_ORDER_UNIQUE', `$.${questionnaire.questionnaireVersion}.questions`, 'Focus order must be unique.'))
  }

  for (const [index, question] of questions.entries()) {
    const qPath = `$.questions[${index}]`
    const registered = registryById.get(question.questionId)
    if (!registered) {
      issues.push(issue('UNKNOWN_QUESTION', 'MASTER_REGISTRY_QUESTION', `${qPath}.questionId`, `${question.questionId} is not registered.`))
      continue
    }
    if (question.fieldName !== registered.fieldName || question.constructId !== registered.constructId || question.questionnaireVersion !== registered.questionnaireVersion) {
      issues.push(issue('QUESTION_FIELD_MISMATCH', 'MASTER_REGISTRY_PAIR', qPath, `${question.questionId} traceability mismatch.`))
    }
    if (!sectionIds.has(question.sectionId)) issues.push(issue('UNKNOWN_SECTION', 'SECTION_REFERENCE', `${qPath}.sectionId`, `${question.sectionId} is unknown.`))
    if (question.requiredForSubmission !== registered.requiredForSubmission) issues.push(issue('REQUIRED_STATE_MISMATCH', 'AMR_REQUIRED_FOR_SUBMISSION', `${qPath}.requiredForSubmission`, 'Required state must follow AMR.'))
    if (question.requiredForScore !== false || question.scoreInput !== false) issues.push(issue('SCORE_INPUT_FORBIDDEN', 'NO_SCORE_INPUT', qPath, 'Score input must remain false.'))
    if (question.predictionFeature !== false) issues.push(issue('PREDICTION_FEATURE_FORBIDDEN', 'NO_PREDICTION_FEATURE', qPath, 'Prediction feature must remain false.'))
    if (question.productionVisible !== false) issues.push(issue('PRODUCTION_VISIBILITY_FORBIDDEN', 'NO_PRODUCTION_VISIBILITY', qPath, 'Production visibility must remain false.'))
    if (question.runtimeControlEnabled !== false) issues.push(issue('RUNTIME_AUTHORIZATION_FORBIDDEN', 'NO_RUNTIME_RENDER', `${qPath}.runtimeControlEnabled`, 'Runtime control must remain disabled.'))
    if (!visibilityRules.has(question.visibilityRule) || question.visibilityRule === 'NOT_AUTHORIZED') issues.push(issue('VISIBILITY_RULE_UNSUPPORTED', 'REGISTERED_VISIBILITY_RULE', `${qPath}.visibilityRule`, 'Visibility rule is not authorized.'))
    if (question.displayOrder !== question.accessibility?.focusOrder) issues.push(issue('FOCUS_ORDER_MISMATCH', 'DISPLAY_FOCUS_ALIGNMENT', qPath, 'Display and focus order must align.'))
    if ((question.accessibility?.touchTargetMinimum ?? 0) < 44) issues.push(issue('TOUCH_TARGET_TOO_SMALL', 'TOUCH_TARGET_MINIMUM_44', `${qPath}.accessibility.touchTargetMinimum`, 'Touch target must be at least 44.'))
    if (!question.accessibility?.screenReaderLabelKey) issues.push(issue('SCREEN_READER_LABEL_MISSING', 'SCREEN_READER_LABEL_REQUIRED', `${qPath}.accessibility.screenReaderLabelKey`, 'Screen reader label is required.'))
    if (question.accessibility?.keyboardSupported !== true || question.accessibility?.colorOnlyStateAllowed !== false) issues.push(issue('ACCESSIBILITY_METADATA_INVALID', 'ACCESSIBILITY_COMPLETE', `${qPath}.accessibility`, 'Keyboard and non-color metadata are required.'))
    if (!localization.has(question.localizationKey) || !localization.has(question.helperTextKey)) issues.push(issue('LOCALIZATION_MISSING', 'QUESTION_COPY_REQUIRED', qPath, 'Question localization keys must resolve.'))

    const control = controlById.get(question.controlId)
    if (!control) {
      issues.push(issue('CONTROL_MISSING', 'CONTROL_REFERENCE', `${qPath}.controlId`, 'Control definition is missing.'))
    } else {
      if (control.minimum !== (registered.min ?? null) || control.maximum !== (registered.max ?? null) || control.step !== (registered.step ?? null)) {
        issues.push(issue('CONTROL_RANGE_MISMATCH', 'AMR_CONTROL_RANGE', `$.controls.${control.controlId}`, 'Control range must match AMR.'))
      }
      if (!arraysEqual(control.allowedValues, allowedValues(registered))) issues.push(issue('CONTROL_ENUM_MISMATCH', 'AMR_CONTROL_ENUM', `$.controls.${control.controlId}`, 'Control values must match AMR.'))
      const expectedMaxLength = registered.responseType === 'OPTIONAL_TEXT' ? registered.max : null
      if (control.maxLength !== expectedMaxLength) issues.push(issue('TEXT_MAX_LENGTH_MISMATCH', 'ACRDC_TEXT_MAX_LENGTH', `$.controls.${control.controlId}.maxLength`, 'Text maximum must match AMR/ACRDC.'))
      if ((control.touchTargetMinimum ?? 0) < 44) issues.push(issue('TOUCH_TARGET_TOO_SMALL', 'TOUCH_TARGET_MINIMUM_44', `$.controls.${control.controlId}.touchTargetMinimum`, 'Touch target must be at least 44.'))
      if (control.runtimeControlEnabled !== false) issues.push(issue('RUNTIME_AUTHORIZATION_FORBIDDEN', 'NO_RUNTIME_RENDER', `$.controls.${control.controlId}.runtimeControlEnabled`, 'Runtime control must remain disabled.'))
    }

    const expectedMissingKeys = registered.missingCodes
      .map((code) => missingByCode.get(code))
      .filter((entry) => entry?.actorSelectable === true && entry?.systemGenerated === false)
      .map((entry) => entry.labelKey)
    if (!arraysEqual(question.missingOptionKeys, expectedMissingKeys)) issues.push(issue('MISSING_PRESENTATION_MISMATCH', 'ACTOR_SELECTABLE_MISSING_ONLY', `${qPath}.missingOptionKeys`, 'Visible missing options must match AMR.'))
    const expectedReference = question.questionId === 'ASDC-PHY-02' ? 'ACRDC-001#/$defs/bodyRegionEventDraft' : 'ACRDC-001#/$defs/response'
    if (question.responseContractReference !== expectedReference) issues.push(issue('RESPONSE_CONTRACT_MISMATCH', 'ACRDC_RESPONSE_REFERENCE', `${qPath}.responseContractReference`, 'ACRDC response reference mismatch.'))
  }

  for (const [index, entry] of (source.localization?.entries ?? []).entries()) {
    if (!Object.hasOwn(entry, 'ko') || !Object.hasOwn(entry, 'en')) issues.push(issue('LOCALIZATION_MISSING', 'KO_EN_REQUIRED', `$.localization.entries[${index}]`, 'Both ko and en are required.'))
    else if (typeof entry.ko !== 'string' || typeof entry.en !== 'string' || !entry.ko.trim() || !entry.en.trim()) issues.push(issue('LOCALIZATION_EMPTY', 'LOCALIZATION_NONEMPTY', `$.localization.entries[${index}]`, 'Localization values cannot be empty.'))
  }
  if (source.localization?.fallbackAcrossLanguagesAuthorized !== false) issues.push(issue('LOCALIZATION_FALLBACK_FORBIDDEN', 'NO_CROSS_LANGUAGE_FALLBACK', '$.localization', 'Cross-language fallback must be false.'))

  const registryMissingByCode = new Map(registry.missingCodes.map((entry) => [entry.code, entry]))
  for (const [index, entry] of (source.missingOptions ?? []).entries()) {
    const registered = registryMissingByCode.get(entry.missingCode)
    if (!registered) issues.push(issue('MISSING_CODE_UNKNOWN', 'AMR_MISSING_CODE', `$.missingOptions[${index}]`, 'Unknown missing code.'))
    else {
      if (entry.actorSelectable !== registered.actorSelectable || entry.systemGenerated !== registered.systemGenerated) issues.push(issue('MISSING_AUTHORITY_MISMATCH', 'AMR_MISSING_AUTHORITY', `$.missingOptions[${index}]`, 'Missing authority must match AMR.'))
      if (entry.systemGenerated && entry.presentedToActor) issues.push(issue('SYSTEM_MISSING_EXPOSED', 'SYSTEM_MISSING_NOT_ACTOR_VISIBLE', `$.missingOptions[${index}]`, 'System missing cannot be shown to actors.'))
      if (entry.countsAsValidResponse !== false) issues.push(issue('MISSING_VALID_RESPONSE_FORBIDDEN', 'MISSING_NOT_VALID_RESPONSE', `$.missingOptions[${index}]`, 'Missing cannot count as a valid response.'))
    }
  }

  const body = questions.find((entry) => entry.questionId === 'ASDC-PHY-02')
  if (source.bodyRegionGuard?.approvedRegionCodes?.length !== 0) issues.push(issue('BODY_REGION_CODE_INVENTED', 'ABR_DICTIONARY_EMPTY', '$.bodyRegionGuard.approvedRegionCodes', 'No ABR codes are approved.'))
  if (source.bodyRegionGuard?.runtimeControlEnabled !== false || body?.runtimeControlEnabled !== false || body?.answeredResponseAuthorized !== false) issues.push(issue('BODY_REGION_CONTROL_ENABLED', 'BODY_REGION_BLOCKED', '$.bodyRegionGuard', 'Body answered control must remain blocked.'))

  const support = questions.find((entry) => entry.questionId === 'ASDC-SUP-01')
  if (support?.visibilityRule !== 'ALWAYS' || source.supportPresentation?.visibilityRule !== 'ALWAYS' || source.supportPresentation?.independentFromScoresAndThresholds !== true) {
    issues.push(issue('SUPPORT_THRESHOLD_DEPENDENCY', 'SUPPORT_ALWAYS_INDEPENDENT', '$.supportPresentation', 'Support must remain independent and always accessible.'))
  }
  if (!arraysEqual(source.supportPresentation?.allowedValues, ['YES', 'NO', 'UNSURE'])) issues.push(issue('SUPPORT_ENUM_MISMATCH', 'SUPPORT_YES_NO_UNSURE', '$.supportPresentation.allowedValues', 'Support values must be YES, NO, UNSURE.'))
  if (source.supportPresentation?.staffProcessingStateExposed !== false) issues.push(issue('STAFF_STATE_EXPOSED', 'STAFF_STATE_SERVER_OWNED', '$.supportPresentation.staffProcessingStateExposed', 'Staff processing cannot be exposed.'))
  if (source.supportPresentation?.noteMaxLength !== 500) issues.push(issue('TEXT_MAX_LENGTH_MISMATCH', 'ACRDC_TEXT_MAX_LENGTH', '$.supportPresentation.noteMaxLength', 'Support note max must be 500.'))

  if (!arraysEqual(source.completion?.allowedStates, REQUIRED_COMPLETION_STATES)) issues.push(issue('COMPLETION_STATES_INVALID', 'LOCAL_COMPLETION_STATES_ONLY', '$.completion.allowedStates', 'Completion states mismatch.'))
  if (!arraysEqual(source.completion?.excludedServerStates, ['SUBMITTED', 'SERVER_ACCEPTED', 'SAVED'])) issues.push(issue('SERVER_COMPLETION_STATE_EXPOSED', 'NO_SERVER_WRITE_STATE', '$.completion.excludedServerStates', 'Server states must remain excluded.'))
  const validationCodes = new Set((source.validationMessages ?? []).map((entry) => entry.errorCode))
  for (const code of REQUIRED_VALIDATION_CODES) if (!validationCodes.has(code)) issues.push(issue('VALIDATION_MESSAGE_MISSING', 'REQUIRED_VALIDATION_MESSAGES', '$.validationMessages', `${code} is missing.`))

  const deduped = dedupeIssues(issues)
  return { ok: deduped.length === 0, issues: deduped, primaryIssue: selectPrimary(deduped), errors: deduped.map((entry) => `${entry.code} (${entry.rule}) ${entry.path}: ${entry.message}`) }
}

function findQuestion(source, questionId) { return combinedQuestions(source).find((entry) => entry.questionId === questionId) }
function findControl(source, questionId) { return source.controls.find((entry) => entry.controlId === `control.${questionId}`) }

export function applyDefinitionMutation(source, mutation) {
  const copy = structuredClone(source)
  const q = mutation.questionId ? findQuestion(copy, mutation.questionId) : null
  const control = mutation.questionId ? findControl(copy, mutation.questionId) : null
  switch (mutation.type) {
    case 'ADD_UNKNOWN_QUESTION': copy.morningQuestionnaire.questions.push({ ...structuredClone(copy.morningQuestionnaire.questions[0]), questionId: 'AQD-UNKNOWN-01', fieldName: 'unknown_field', displayOrder: 99, accessibility: { ...copy.morningQuestionnaire.questions[0].accessibility, focusOrder: 99 } }); break
    case 'QUESTION_FIELD_MISMATCH': q.fieldName = 'wrong_field'; break
    case 'DUPLICATE_DISPLAY_ORDER': q.displayOrder = mutation.value; break
    case 'DUPLICATE_FOCUS_ORDER': q.accessibility.focusOrder = mutation.value; break
    case 'UNKNOWN_SECTION': q.sectionId = 'UNKNOWN_SECTION'; break
    case 'CONTROL_RANGE': control.maximum = mutation.value; break
    case 'CONTROL_ENUM': control.allowedValues.push(mutation.value); break
    case 'DELETE_LOCALIZATION_LOCALE': delete copy.localization.entries.find((entry) => entry.key === mutation.key)[mutation.locale]; break
    case 'EMPTY_LOCALIZATION': copy.localization.entries.find((entry) => entry.key === mutation.key)[mutation.locale] = ''; break
    case 'EXPOSE_SYSTEM_MISSING': copy.missingOptions.find((entry) => entry.missingCode === mutation.missingCode).presentedToActor = true; break
    case 'MISSING_COUNTS_VALID': copy.missingOptions.find((entry) => entry.missingCode === mutation.missingCode).countsAsValidResponse = true; break
    case 'SUPPORT_THRESHOLD': q.visibilityRule = 'FATIGUE_THRESHOLD'; copy.visibilityRules.push({ ruleId: 'FATIGUE_THRESHOLD', ruleType: 'THRESHOLD', status: 'NOT_AUTHORIZED', clinicalOrScoreBased: true }); break
    case 'ENABLE_BODY': q.runtimeControlEnabled = true; q.answeredResponseAuthorized = true; copy.bodyRegionGuard.runtimeControlEnabled = true; break
    case 'ADD_BODY_CODE': copy.bodyRegionGuard.approvedRegionCodes.push(mutation.value); break
    case 'PRODUCTION_VISIBLE': q.productionVisible = true; break
    case 'SCORE_INPUT': q.scoreInput = true; break
    case 'PREDICTION_FEATURE': q.predictionFeature = true; break
    case 'UNKNOWN_VISIBILITY': q.visibilityRule = 'UNKNOWN_RULE'; break
    case 'EXPOSE_STAFF_STATE': copy.supportPresentation.staffProcessingStateExposed = true; break
    case 'SMALL_TOUCH_TARGET': q.accessibility.touchTargetMinimum = mutation.value; control.touchTargetMinimum = mutation.value; break
    case 'REMOVE_SR_LABEL': q.accessibility.screenReaderLabelKey = ''; break
    case 'FOCUS_MISMATCH': q.accessibility.focusOrder = mutation.value; break
    case 'TEXT_MAX': control.maxLength = mutation.value; copy.supportPresentation.noteMaxLength = mutation.value; break
    case 'RUNTIME_FLAG': copy.metadata[mutation.flag] = true; break
    default: throw new Error(`Unknown mutation ${mutation.type}`)
  }
  return copy
}

export function validateSyntheticScenario(fixture, source, registry, runtimeContract) {
  if (fixture.mutation) return validateQuestionnaireDefinition(applyDefinitionMutation(source, fixture.mutation), registry, runtimeContract)
  const issues = []
  const scenario = fixture.scenario
  if (!scenario || !['ko', 'en'].includes(scenario.locale)) issues.push(issue('SCENARIO_LOCALE_INVALID', 'KO_EN_LOCALE', '$.scenario.locale', 'Scenario locale must be ko or en.'))
  if (scenario?.mode === 'PRESENTATION_ONLY') {
    if (scenario.expectedNoticeKey !== source.bodyRegionGuard.blockedNoticeKey || source.bodyRegionGuard.runtimeControlEnabled !== false) issues.push(issue('BODY_PRESENTATION_ASSERTION_FAILED', 'BODY_REGION_BLOCKED', '$.scenario', 'Body blocked notice assertion failed.'))
  } else if (scenario?.document) {
    const runtime = validateRuntimeContractDocument(scenario.document, runtimeContract, registry)
    if (!runtime.ok) issues.push(issue('RUNTIME_CONTRACT_REJECTION', 'ACRDC_SYNTHETIC_DOCUMENT', '$.scenario.document', runtime.errors.join(' | ')))
  }
  if (scenario?.expectedCompletion === 'READY_FOR_SUBMISSION' && source.completion.registryRequiredQuestionCount !== 0) issues.push(issue('COMPLETION_EXPECTATION_MISMATCH', 'AMR_REQUIRED_COMPLETION', '$.scenario.expectedCompletion', 'Completion expectation mismatch.'))
  const deduped = dedupeIssues(issues)
  return { ok: deduped.length === 0, issues: deduped, primaryIssue: selectPrimary(deduped), errors: deduped.map((entry) => `${entry.code} (${entry.rule}) ${entry.path}: ${entry.message}`) }
}

export async function listQuestionnaireFixtureFiles(disposition) {
  const directory = path.join(questionnaireFixtureRoot, disposition)
  const names = (await readdir(directory)).filter((name) => name.endsWith('.json')).sort()
  return names.map((name) => path.join(directory, name))
}
export async function readQuestionnaireFixture(filePath) { return JSON.parse(await readFile(filePath, 'utf8')) }
export function questionnaireRelativePath(filePath) { return path.relative(root, filePath).replaceAll(path.sep, '/') }
