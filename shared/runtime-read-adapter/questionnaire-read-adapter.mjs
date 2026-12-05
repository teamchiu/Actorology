function errorDefinition(contract, errorCode) {
  return contract.errorContract.find((entry) => entry.errorCode === errorCode)
}

function failure(contract, errorCode, rule, path, detail) {
  const definition = errorDefinition(contract, errorCode)
  return {
    ok: false,
    error: {
      errorCode,
      rule: rule ?? definition?.rule ?? 'UNSPECIFIED_RULE',
      message: definition?.safeMessage ?? 'The adapter input is invalid.',
      path,
      ...(detail ? { detail } : {}),
    },
  }
}

function equal(left, right) { return JSON.stringify(left) === JSON.stringify(right) }
function unique(values) { return new Set(values).size === values.length }
function allQuestions(definition) { return [...definition.morningQuestionnaire.questions, ...definition.exposureQuestionnaire.questions] }

function registryAllowedValues(question) {
  if (question.responseType === 'ENUM' || question.responseType === 'ENUM_CANDIDATE') return (question.anchors ?? []).map((entry) => entry.value)
  if (question.responseType === 'ORDINAL_1_5_CANDIDATE') return Array.from({ length: question.max - question.min + 1 }, (_, index) => question.min + index)
  return []
}

export function validateFrozenAdapterSources(contract, registry, runtimeContract, definition) {
  const meta = contract.metadata
  const runtime = runtimeContract['x-actorology']
  const issues = []
  const add = (errorCode, rule, path, detail) => issues.push(failure(contract, errorCode, rule, path, detail).error)

  if (registry.metadata.registryId !== meta.registryId || registry.metadata.masterRegistryVersion !== meta.registryVersion) add('FROZEN_SOURCE_VERSION_MISMATCH', 'AMR_ACRDC_AQD_VERSION_PIN', '$.metadata.registryVersion', 'AMR pin mismatch.')
  if (runtime.contractId !== meta.runtimeContractId || runtime.contractVersion !== meta.runtimeContractVersion) add('FROZEN_SOURCE_VERSION_MISMATCH', 'AMR_ACRDC_AQD_VERSION_PIN', '$.metadata.runtimeContractVersion', 'ACRDC pin mismatch.')
  if (definition.metadata.definitionId !== meta.questionnaireDefinitionId || definition.metadata.definitionVersion !== meta.questionnaireDefinitionVersion) add('FROZEN_SOURCE_VERSION_MISMATCH', 'AMR_ACRDC_AQD_VERSION_PIN', '$.metadata.questionnaireDefinitionVersion', 'AQD pin mismatch.')
  if (definition.metadata.registryVersion !== meta.registryVersion || definition.metadata.runtimeContractVersion !== meta.runtimeContractVersion) add('FROZEN_SOURCE_VERSION_MISMATCH', 'AMR_ACRDC_AQD_VERSION_PIN', '$.metadata', 'AQD dependency pin mismatch.')

  const questions = allQuestions(definition)
  const registryById = new Map(registry.questions.map((entry) => [entry.questionId, entry]))
  const controls = new Map(definition.controls.map((entry) => [entry.controlId, entry]))
  const localization = new Map(definition.localization.entries.map((entry) => [entry.key, entry]))
  const focusByQuestionnaire = [definition.morningQuestionnaire, definition.exposureQuestionnaire]
  if (definition.morningQuestionnaire.questions.length !== 10 || definition.exposureQuestionnaire.questions.length !== 1 || questions.length !== 11) add('FROZEN_SOURCE_VERSION_MISMATCH', 'CANONICAL_QUESTION_COUNT_10_PLUS_1', '$.questionnaires', 'Canonical question count mismatch.')

  for (const questionnaire of focusByQuestionnaire) {
    const display = questionnaire.questions.map((entry) => entry.displayOrder)
    const focus = questionnaire.questions.map((entry) => entry.accessibility.focusOrder)
    if (!unique(display) || !unique(focus) || questionnaire.questions.some((entry) => entry.displayOrder !== entry.accessibility.focusOrder)) add('FOCUS_ORDER_INVALID', 'FOCUS_ORDER_UNIQUE_ALIGNED', `$.${questionnaire.questionnaireVersion}`, 'Display and focus order must be unique and aligned.')
  }

  for (const question of questions) {
    const registered = registryById.get(question.questionId)
    if (!registered) { add('UNKNOWN_QUESTION', 'AMR_QUESTION_ID', `$.questions.${question.questionId}`, 'AQD question is not in AMR.'); continue }
    if (question.fieldName !== registered.fieldName || question.constructId !== registered.constructId || question.questionnaireVersion !== registered.questionnaireVersion) add('QUESTION_FIELD_MISMATCH', 'AMR_QUESTION_FIELD_PAIR', `$.questions.${question.questionId}`, 'AQD/AMR traceability mismatch.')
    if (question.productionVisible !== false) add('PRODUCTION_VISIBILITY_VIOLATION', 'PRODUCTION_VISIBILITY_FALSE', `$.questions.${question.questionId}.productionVisible`)
    if (question.scoreInput !== false || question.requiredForScore !== false) add('SCORE_HOOK_DETECTED', 'NO_SCORE_READINESS_RISK_HOOK', `$.questions.${question.questionId}.scoreInput`)
    if (question.predictionFeature !== false) add('PREDICTION_HOOK_DETECTED', 'NO_PREDICTION_HOOK', `$.questions.${question.questionId}.predictionFeature`)
    if (!localization.has(question.localizationKey) || !localization.has(question.helperTextKey)) add('LOCALIZATION_MISSING', 'EXACT_LOCALE_COPY_REQUIRED', `$.questions.${question.questionId}`, 'Question localization key is missing.')
    const control = controls.get(question.controlId)
    if (!control) { add('CONTROL_CONTRACT_MISMATCH', 'AQD_AMR_CONTROL_PARITY', `$.controls.${question.controlId}`, 'Control is missing.'); continue }
    if (control.minimum !== (registered.min ?? null) || control.maximum !== (registered.max ?? null) || control.step !== (registered.step ?? null) || !equal(control.allowedValues, registryAllowedValues(registered))) add('CONTROL_CONTRACT_MISMATCH', 'AQD_AMR_CONTROL_PARITY', `$.controls.${question.controlId}`, 'Control range or enum differs from AMR.')
  }

  for (const [index, entry] of definition.localization.entries.entries()) {
    if (typeof entry.ko !== 'string' || !entry.ko.trim() || typeof entry.en !== 'string' || !entry.en.trim()) add('LOCALIZATION_MISSING', 'EXACT_LOCALE_COPY_REQUIRED', `$.localization.entries[${index}]`, 'Both locale values must be non-empty.')
  }

  const body = questions.find((entry) => entry.questionId === contract.bodyRegionPolicy.questionId)
  const bodyControl = controls.get(body?.controlId)
  if (definition.bodyRegionGuard.runtimeControlEnabled !== false || body?.runtimeControlEnabled !== false || body?.answeredResponseAuthorized !== false || bodyControl?.runtimeControlEnabled !== false) add('BODY_REGION_CONTROL_ENABLED', 'BODY_REGION_CONTROL_DISABLED', '$.bodyRegionGuard', 'Body-region answered control must remain disabled.')
  if (definition.bodyRegionGuard.approvedRegionCodes.length !== 0 || contract.bodyRegionPolicy.regionCodes.length !== 0) add('BODY_REGION_DICTIONARY_UNAVAILABLE', 'BODY_REGION_ANSWERED_BLOCKED', '$.bodyRegionGuard.approvedRegionCodes', 'No body-region codes are approved.')
  if (definition.supportPresentation.visibilityRule !== 'ALWAYS' || definition.supportPresentation.independentFromScoresAndThresholds !== true || !equal(definition.supportPresentation.allowedValues, contract.supportPolicy.allowedValues)) add('CONTROL_CONTRACT_MISMATCH', 'SUPPORT_ALWAYS_INDEPENDENT', '$.supportPresentation', 'Support mapping must remain independent.')

  return { ok: issues.length === 0, issues, primaryIssue: issues[0] ?? null }
}

function resolveCopy(localization, key, locale, contract, path) {
  const entry = localization.get(key)
  if (!entry || typeof entry[locale] !== 'string' || !entry[locale].trim()) return failure(contract, 'LOCALIZATION_MISSING', 'EXACT_LOCALE_COPY_REQUIRED', path)
  return { ok: true, value: entry[locale] }
}

function validateAnsweredValue(question, registered, control, value, contract, path) {
  if (question.questionId === contract.bodyRegionPolicy.questionId) return failure(contract, 'BODY_REGION_DICTIONARY_UNAVAILABLE', 'BODY_REGION_ANSWERED_BLOCKED', path)
  if (registered.responseType === 'INTEGER_MINUTES' || registered.responseType === 'ORDINAL_1_5_CANDIDATE') {
    if (!Number.isInteger(value)) return failure(contract, 'INVALID_LOCAL_RESPONSE', 'ACRDC_LOCAL_RESPONSE_UNION', path)
  } else if (registered.responseType === 'NUMERIC_RATING_0_10' || registered.responseType === 'SCALE_0_10' || registered.responseType === 'SCALE_0_10_RESEARCH_ANCHOR') {
    if (typeof value !== 'number' || !Number.isFinite(value)) return failure(contract, 'INVALID_LOCAL_RESPONSE', 'ACRDC_LOCAL_RESPONSE_UNION', path)
  } else if (registered.responseType === 'ENUM' || registered.responseType === 'ENUM_CANDIDATE') {
    if (typeof value !== 'string' || !control.allowedValues.includes(value)) return failure(contract, 'INVALID_LOCAL_RESPONSE', 'ACRDC_LOCAL_RESPONSE_UNION', path)
    return { ok: true }
  } else if (registered.responseType === 'OPTIONAL_TEXT') {
    if (typeof value !== 'string' || value.length > control.maxLength) return failure(contract, 'INVALID_LOCAL_RESPONSE', 'ACRDC_LOCAL_RESPONSE_UNION', path)
    return { ok: true }
  } else return failure(contract, 'INVALID_LOCAL_RESPONSE', 'ACRDC_LOCAL_RESPONSE_UNION', path)
  if (value < control.minimum || value > control.maximum || ((value - control.minimum) / control.step) % 1 !== 0) return failure(contract, 'INVALID_LOCAL_RESPONSE', 'ACRDC_LOCAL_RESPONSE_UNION', path)
  return { ok: true }
}

function validateLocalResponses(input, selectedQuestions, registry, definition, contract) {
  const responses = input.localResponses ?? []
  if (!Array.isArray(responses)) return failure(contract, 'INVALID_LOCAL_RESPONSE', 'ACRDC_LOCAL_RESPONSE_UNION', '$.localResponses')
  const selected = new Map(selectedQuestions.map((entry) => [entry.questionId, entry]))
  const registryById = new Map(registry.questions.map((entry) => [entry.questionId, entry]))
  const registryByField = new Map(registry.questions.map((entry) => [entry.fieldName, entry]))
  const missingByCode = new Map(registry.missingCodes.map((entry) => [entry.code, entry]))
  const controls = new Map(definition.controls.map((entry) => [entry.controlId, entry]))
  const seen = new Set()
  for (let index = 0; index < responses.length; index += 1) {
    const response = responses[index]
    const path = `$.localResponses[${index}]`
    if (!response || typeof response !== 'object' || Array.isArray(response)) return failure(contract, 'INVALID_LOCAL_RESPONSE', 'ACRDC_LOCAL_RESPONSE_UNION', path)
    const registered = registryById.get(response.questionId)
    if (!registered) return failure(contract, 'UNKNOWN_QUESTION', 'AMR_QUESTION_ID', `${path}.questionId`)
    if (!registryByField.has(response.fieldName)) return failure(contract, 'UNKNOWN_FIELD', 'AMR_FIELD_NAME', `${path}.fieldName`)
    if (registered.fieldName !== response.fieldName) return failure(contract, 'QUESTION_FIELD_MISMATCH', 'AMR_QUESTION_FIELD_PAIR', path)
    if (!selected.has(response.questionId) || seen.has(response.questionId)) return failure(contract, 'INVALID_LOCAL_RESPONSE', 'ACRDC_LOCAL_RESPONSE_UNION', path)
    seen.add(response.questionId)
    if (response.responseState === 'ANSWERED') {
      if (!Object.hasOwn(response, 'value') || Object.hasOwn(response, 'missingCode')) return failure(contract, 'INVALID_LOCAL_RESPONSE', 'ACRDC_LOCAL_RESPONSE_UNION', path)
      const result = validateAnsweredValue(selected.get(response.questionId), registered, controls.get(selected.get(response.questionId).controlId), response.value, contract, path)
      if (!result.ok) return result
    } else if (response.responseState === 'MISSING') {
      if (!Object.hasOwn(response, 'missingCode') || Object.hasOwn(response, 'value')) return failure(contract, 'INVALID_LOCAL_RESPONSE', 'ACRDC_LOCAL_RESPONSE_UNION', path)
      const missing = missingByCode.get(response.missingCode)
      if (!missing || !registered.missingCodes.includes(response.missingCode)) return failure(contract, 'INVALID_LOCAL_RESPONSE', 'ACRDC_LOCAL_RESPONSE_UNION', `${path}.missingCode`)
      if (missing.systemGenerated || !missing.actorSelectable) return failure(contract, 'SYSTEM_MISSING_EXPOSED', 'ACTOR_SELECTABLE_MISSING_ONLY', `${path}.missingCode`)
    } else return failure(contract, 'INVALID_LOCAL_RESPONSE', 'ACRDC_LOCAL_RESPONSE_UNION', `${path}.responseState`)
  }
  return { ok: true, responses }
}

export function createQuestionnaireViewModel(input, sources) {
  const { contract, registry, runtimeContract, definition } = sources
  const environment = validateFrozenAdapterSources(contract, registry, runtimeContract, definition)
  if (!environment.ok) return { ok: false, error: environment.primaryIssue }
  if (!input || typeof input !== 'object' || Array.isArray(input)) return failure(contract, 'INVALID_LOCAL_RESPONSE', 'INPUT_DATA_MINIMIZATION', '$')
  for (const key of Object.keys(input)) {
    if (key === 'risk' || key === 'readiness' || key === 'recovery' || key === 'score') return failure(contract, 'SCORE_HOOK_DETECTED', 'NO_SCORE_READINESS_RISK_HOOK', `$.${key}`)
    if (key === 'prediction') return failure(contract, 'PREDICTION_HOOK_DETECTED', 'NO_PREDICTION_HOOK', `$.${key}`)
    if (!contract.inputContract.allowedFields.includes(key)) return failure(contract, 'INVALID_LOCAL_RESPONSE', 'INPUT_DATA_MINIMIZATION', `$.${key}`)
  }
  if (!contract.inputContract.supportedQuestionnaires.includes(input.questionnaireVersion)) return failure(contract, 'QUESTIONNAIRE_NOT_FOUND', 'FROZEN_QUESTIONNAIRE_VERSION', '$.questionnaireVersion')
  if (!contract.inputContract.supportedLocales.includes(input.locale)) return failure(contract, 'UNSUPPORTED_LOCALE', 'EXPLICIT_KO_EN_ONLY', '$.locale')

  const questionnaire = input.questionnaireVersion === definition.metadata.morningQuestionnaireVersion ? definition.morningQuestionnaire : definition.exposureQuestionnaire
  const sectionDefinitions = input.questionnaireVersion === definition.metadata.morningQuestionnaireVersion ? definition.sections.morning : definition.sections.exposure
  const selectedQuestions = [...questionnaire.questions].sort((a, b) => a.displayOrder - b.displayOrder)
  const responseResult = validateLocalResponses(input, selectedQuestions, registry, definition, contract)
  if (!responseResult.ok) return responseResult
  const responseByQuestion = new Map(responseResult.responses.map((entry) => [entry.questionId, entry]))
  const localization = new Map(definition.localization.entries.map((entry) => [entry.key, entry]))
  const missingByLabel = new Map(definition.missingOptions.map((entry) => [entry.labelKey, entry]))
  const controls = new Map(definition.controls.map((entry) => [entry.controlId, entry]))

  const mappedQuestions = []
  for (const question of selectedQuestions) {
    const wording = resolveCopy(localization, question.localizationKey, input.locale, contract, `$.localization.${question.localizationKey}`)
    if (!wording.ok) return wording
    const helper = resolveCopy(localization, question.helperTextKey, input.locale, contract, `$.localization.${question.helperTextKey}`)
    if (!helper.ok) return helper
    const srLabel = resolveCopy(localization, question.accessibility.screenReaderLabelKey, input.locale, contract, '$.accessibility.screenReaderLabelKey')
    if (!srLabel.ok) return srLabel
    const srHelp = resolveCopy(localization, question.accessibility.screenReaderHelpKey, input.locale, contract, '$.accessibility.screenReaderHelpKey')
    if (!srHelp.ok) return srHelp
    const missingOptions = []
    for (const key of question.missingOptionKeys) {
      const missing = missingByLabel.get(key)
      if (!missing || missing.systemGenerated || !missing.actorSelectable || !missing.presentedToActor) continue
      const label = resolveCopy(localization, key, input.locale, contract, `$.localization.${key}`)
      if (!label.ok) return label
      missingOptions.push({ missingCode: missing.missingCode, label: label.value, countsAsValidResponse: false })
    }
    const control = controls.get(question.controlId)
    const blocked = question.questionId === contract.bodyRegionPolicy.questionId
    const localResponse = responseByQuestion.get(question.questionId) ?? null
    mappedQuestions.push({
      questionId: question.questionId,
      fieldName: question.fieldName,
      constructId: question.constructId,
      sectionId: question.sectionId,
      displayOrder: question.displayOrder,
      focusOrder: question.accessibility.focusOrder,
      submissionRequirement: question.submissionRequirement,
      presentationStatus: question.presentationStatus,
      control: {
        controlType: control.controlType,
        valueType: control.valueType,
        minimum: control.minimum,
        maximum: control.maximum,
        step: control.step,
        allowedValues: [...control.allowedValues],
        maxLength: control.maxLength,
        enabled: !blocked && control.runtimeControlEnabled === false,
        keyboardSupported: control.keyboardSupported,
        touchTargetMinimum: control.touchTargetMinimum,
      },
      wording: wording.value,
      helperText: helper.value,
      missingOptions,
      accessibility: {
        screenReaderLabel: srLabel.value,
        screenReaderHelp: srHelp.value,
        focusOrder: question.accessibility.focusOrder,
        keyboardSupported: question.accessibility.keyboardSupported,
        touchTargetMinimum: question.accessibility.touchTargetMinimum,
        errorAnnouncementMode: question.accessibility.errorAnnouncementMode,
        requiredStateAnnouncement: question.accessibility.requiredStateAnnouncement,
        missingStateAnnouncement: question.accessibility.missingStateAnnouncement,
        colorOnlyStateAllowed: false,
      },
      visibility: { ruleId: question.visibilityRule, alwaysAccessible: question.visibilityRule === 'ALWAYS' },
      productionVisible: false,
      scoreInput: false,
      predictionFeature: false,
      blockedReason: blocked ? contract.bodyRegionPolicy.blockedReason : null,
      localState: localResponse?.responseState ?? 'UNANSWERED',
      localResponse,
    })
  }

  const sections = []
  for (const section of [...sectionDefinitions].sort((a, b) => a.displayOrder - b.displayOrder)) {
    const title = resolveCopy(localization, section.titleKey, input.locale, contract, `$.localization.${section.titleKey}`)
    if (!title.ok) return title
    sections.push({ sectionId: section.sectionId, displayOrder: section.displayOrder, title: title.value, questions: mappedQuestions.filter((entry) => entry.sectionId === section.sectionId).map((entry) => entry.questionId) })
  }

  const activeQuestions = mappedQuestions.filter((entry) => !entry.blockedReason)
  const answeredCount = mappedQuestions.filter((entry) => entry.localState === 'ANSWERED').length
  const missingCount = mappedQuestions.filter((entry) => entry.localState === 'MISSING').length
  const respondedActive = activeQuestions.filter((entry) => entry.localState !== 'UNANSWERED').length
  const required = selectedQuestions.filter((entry) => entry.requiredForSubmission)
  const unansweredRequired = required.filter((entry) => !responseByQuestion.has(entry.questionId)).length
  let completionState = 'NOT_STARTED'
  if (answeredCount + missingCount > 0) completionState = 'IN_PROGRESS'
  if (unansweredRequired > 0) completionState = 'BLOCKED_BY_REQUIRED_RESPONSE'
  else if (answeredCount + missingCount > 0) completionState = 'READY_FOR_SUBMISSION'
  if (activeQuestions.length > 0 && respondedActive === activeQuestions.length) completionState = 'COMPLETED_LOCALLY_NOT_SUBMITTED'
  const completionLabel = resolveCopy(localization, `completion.${completionState}`, input.locale, contract, `$.localization.completion.${completionState}`)
  if (!completionLabel.ok) return completionLabel

  const validationMessages = {}
  for (const entry of definition.validationMessages) {
    const resolved = resolveCopy(localization, entry.localizationKey, input.locale, contract, `$.localization.${entry.localizationKey}`)
    if (!resolved.ok) return resolved
    validationMessages[entry.errorCode] = resolved.value
  }
  const notices = {}
  for (const [name, key] of Object.entries({ privacy: 'notice.privacy', support: 'notice.support', bodyRegionBlocked: 'notice.bodyRegionBlocked', completion: 'notice.completion' })) {
    const resolved = resolveCopy(localization, key, input.locale, contract, `$.localization.${key}`)
    if (!resolved.ok) return resolved
    notices[name] = resolved.value
  }

  return {
    ok: true,
    value: {
      adapterId: contract.metadata.adapterId,
      adapterVersion: contract.metadata.adapterVersion,
      questionnaireVersion: input.questionnaireVersion,
      locale: input.locale,
      status: input.questionnaireVersion === contract.metadata.exposureQuestionnaireVersion ? 'DRAFT_NOT_RUNTIME_AUTHORIZED' : 'DEVELOPMENT_READ_ADAPTER_DRAFT',
      runtimeRenderable: false,
      sections,
      questions: mappedQuestions,
      validationMessages,
      notices,
      completion: {
        state: completionState,
        label: completionLabel.value,
        requiredCount: required.length,
        unansweredRequiredCount: unansweredRequired,
        answeredCount,
        missingCount,
        unansweredCount: mappedQuestions.length - answeredCount - missingCount,
        locallyComplete: completionState === 'READY_FOR_SUBMISSION' || completionState === 'COMPLETED_LOCALLY_NOT_SUBMITTED',
        scoreOrReadinessMeaning: false,
      },
    },
  }
}
