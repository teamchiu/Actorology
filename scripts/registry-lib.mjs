export const REQUIRED_METADATA = Object.freeze({
  registryId: 'AMR-001',
  masterRegistryVersion: 'AMR-1.0-DRAFT',
  frameworkVersion: 'AMSF-1.0',
  itemManualVersion: 'AISM-1.0',
  morningQuestionnaireVersion: 'ASDC-Q-0.1',
  exposureQuestionnaireVersion: 'APEX-Q-0.1',
  interventionDictionaryVersion: 'ATCI-DICT-0.1',
  calculationVersion: 'ACALC-0.3',
  validationProtocolVersion: 'AVPP-1.0',
  traceabilityVersion: 'ATM-0.2',
  registryStatus: 'DEVELOPMENT_MASTER_DRAFT',
  compositeAuthorized: false,
  predictionAuthorized: false,
  productionIndividualAccessAuthorized: false,
  runtimeMigrationAuthorized: false,
})

const PROHIBITED_OUTPUTS = [
  'Readiness Score',
  'Recovery Score',
  'Risk Score',
  'Injury Risk',
  'Shooting Clearance',
  'Fit to Shoot',
  'Red/Orange/Yellow/Green Status',
  'Focus/Watch/OK Status',
  'Actor Ranking',
  'Production Exposure Total',
  'RPE × Duration',
  'Prediction',
  'Forecast',
]

const UNSAFE_LEGACY_FIELDS = new Set([
  'mentalTension',
  'sceneDemand',
  'perceivedRecovery',
  'energyLevel',
  'metrics.readiness',
  'metrics.sceneRisk',
  'metrics.actionLevel',
])

function duplicates(values) {
  const seen = new Set()
  return values.filter((value) => seen.size === seen.add(value).size)
}

function noEmptyStrings(value) {
  if (typeof value === 'string') return value.trim().length > 0
  if (Array.isArray(value)) return value.every(noEmptyStrings)
  if (value && typeof value === 'object') return Object.values(value).every(noEmptyStrings)
  return true
}

function result(rule, ok, detail = 'PASS') {
  return { rule, ok, detail: ok ? 'PASS' : detail }
}

export function validateRegistry(registry, generation = {}) {
  const constructIds = registry.constructs.map((entry) => entry.constructId)
  const questionIds = registry.questions.map((entry) => entry.questionId)
  const fieldNames = registry.questions.map((entry) => entry.fieldName)
  const missingCodes = registry.missingCodes.map((entry) => entry.code)
  const constructSet = new Set(constructIds)
  const versionSet = new Set(registry.versions.map((entry) => entry.version))
  const missingSet = new Set(missingCodes)
  const questionById = new Map(registry.questions.map((entry) => [entry.questionId, entry]))
  const actor = registry.accessMatrix.find((entry) => entry.role === 'ACTOR')
  const production = registry.accessMatrix.find((entry) => entry.role === 'PRODUCTION')
  const support = questionById.get('ASDC-SUP-01')
  const globalCondition = questionById.get('ASDC-GLB-01')
  const sleepDuration = questionById.get('ASDC-SLP-01')
  const metadataValid = Object.entries(REQUIRED_METADATA)
    .every(([key, value]) => registry.metadata[key] === value)
  const traceabilityResolves = registry.traceability.every((entry) => {
    const question = questionById.get(entry.questionId)
    return question && question.fieldName === entry.fieldName && question.constructId === entry.constructId
  }) && registry.questions.every((question) =>
    registry.traceability.some((entry) => entry.questionId === question.questionId))

  return [
    result('master registry metadata is valid', metadataValid, 'Required metadata does not match AMR-001.'),
    result('construct IDs are unique', duplicates(constructIds).length === 0, `Duplicates: ${duplicates(constructIds).join(', ')}`),
    result('question IDs are unique', duplicates(questionIds).length === 0, `Duplicates: ${duplicates(questionIds).join(', ')}`),
    result('field names are unique', duplicates(fieldNames).length === 0, `Duplicates: ${duplicates(fieldNames).join(', ')}`),
    result('all questions resolve to a construct', registry.questions.every((entry) => constructSet.has(entry.constructId)), 'Question has an unknown construct.'),
    result('all version references resolve', registry.questions.every((entry) => versionSet.has(entry.questionnaireVersion)) && registry.constructs.every((entry) => versionSet.has(entry.frameworkVersion)), 'Questionnaire or framework version is missing.'),
    result('all missing code references resolve', registry.questions.every((entry) => entry.missingCodes.every((code) => missingSet.has(code))), 'Question has an unknown missing code.'),
    result('all scoreInput values are false', registry.questions.every((entry) => entry.scoreInput === false)),
    result('all requiredForScore values are false', registry.questions.every((entry) => entry.requiredForScore === false)),
    result('all productionVisible values are false', registry.questions.every((entry) => entry.productionVisible === false)),
    result('no question is APPROVED_CORE', registry.questions.every((entry) => entry.validationStatus !== 'APPROVED_CORE')),
    result('no question is a prediction feature', registry.questions.every((entry) => entry.predictionFeature === false)),
    result('support request remains an independent operational event', support?.operationalEvent === true && support.scoreCandidate === false && support.higherMeans === 'NOT_SCORED'),
    result('global condition remains a validation anchor', globalCondition?.validationAnchor === true && globalCondition.scoreInput === false),
    result('sleep duration remains non-monotonic', sleepDuration?.higherMeans === 'NON_MONOTONIC'),
    result('unsafe legacy fields cannot auto-migrate', registry.legacyAliases.filter((entry) => UNSAFE_LEGACY_FIELDS.has(entry.legacyField)).every((entry) => entry.classification !== 'RENAME_SAFE' && entry.automaticMigrationAuthorized === false)),
    result('deprecated composites have no canonical field', registry.legacyAliases.filter((entry) => entry.legacyField.startsWith('metrics.')).every((entry) => entry.canonicalCandidate === null)),
    result('actors cannot access other actors measurements', actor?.crossUserAccess === false),
    result('production has no individual measurement access', production?.individualMeasurementAccess === false && production.assignedProjectIndividualData === false),
    result('registry can be serialized to JSON', JSON.stringify(JSON.parse(JSON.stringify(registry))) === JSON.stringify(registry)),
    result('authoritative source and adapters do not drift', generation.adapterDriftFree === true, 'Run npm run registry:export to regenerate adapters.'),
    result('generated artifact is deterministic', generation.artifactDeterministic === true, 'Generated output differs across identical runs.'),
    result('all traceability entries resolve', traceabilityResolves, 'Traceability does not resolve one-to-one to canonical questions.'),
    result('no empty string placeholders exist', noEmptyStrings(registry), 'Use an explicit controlled placeholder instead of an empty string.'),
    result('prohibited canonical outputs are absent', registry.canonicalOutputs.every((output) => !PROHIBITED_OUTPUTS.includes(output)), 'A prohibited output was registered.'),
    result('missing codes are unique and never valid responses', duplicates(missingCodes).length === 0 && registry.missingCodes.every((entry) => entry.countsAsValidResponse === false)),
  ]
}

export function validationFailures(results) {
  return results.filter((entry) => !entry.ok)
}
