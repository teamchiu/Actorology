import { readFile, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import Ajv2020 from 'ajv/dist/2020.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

export const contractSourcePath = path.join(root, 'shared', 'runtime-data-contract', 'canonical-runtime-data-contract.v0.1.schema.json')
export const registrySourcePath = path.join(root, 'shared', 'measurement-registry', 'master-registry.json')
export const fixtureRoot = path.join(root, 'shared', 'runtime-data-contract', 'fixtures')

const SUPPORTED_RESPONSE_TYPES = new Set([
  'INTEGER_MINUTES', 'ORDINAL_1_5_CANDIDATE', 'NUMERIC_RATING_0_10', 'ENUM',
  'ENUM_CANDIDATE', 'OPTIONAL_TEXT', 'MULTI_EVENT_CANDIDATE',
])

const ISSUE_PRIORITY = new Map([
  ['CLIENT_SERVER_FIELD_FORBIDDEN', 1],
  ['PROHIBITED_OUTCOME_FIELD', 1],
  ['PROHIBITED_CLINICAL_FIELD', 1],
  ['AUTHORITY_POLICY_MUTATION', 1],
  ['DUPLICATE_BODY_REGION', 2],
  ['DUPLICATE_BODY_EVENT_ID', 2],
  ['BODY_REGION_CODE_NOT_APPROVED', 3],
  ['RESPONSE_STATE_CONFLICT', 3],
  ['SERVER_VERIFICATION_NOT_TRUE', 3],
  ['SERVER_VERIFICATION_FIELD_REQUIRED', 3],
  ['SERVER_VERIFICATION_REQUIRED', 3],
  ['UNKNOWN_PROPERTY', 4],
  ['SCHEMA_BRANCH_UNKNOWN_PROPERTY', 100],
  ['SCHEMA_ONE_OF', 100],
])

export async function loadRuntimeContractSource() {
  return JSON.parse(await readFile(contractSourcePath, 'utf8'))
}

export async function loadMasterRegistry() {
  return JSON.parse(await readFile(registrySourcePath, 'utf8'))
}

function isDateTime(value) {
  if (typeof value !== 'string') return false
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value)) return false
  return Number.isFinite(Date.parse(value))
}

export function createSchemaValidator(source) {
  const ajv = new Ajv2020({ allErrors: true, strict: false })
  ajv.addFormat('date-time', { type: 'string', validate: isDateTime })
  return ajv.compile(source)
}

function issue(code, rule, pathValue, message) {
  return { code, rule, path: pathValue, message }
}

function collectKeyPaths(value, sought, currentPath = '$', found = []) {
  if (Array.isArray(value)) {
    value.forEach((entry, index) => collectKeyPaths(entry, sought, `${currentPath}[${index}]`, found))
    return found
  }
  if (!value || typeof value !== 'object') return found
  for (const [key, nested] of Object.entries(value)) {
    const nextPath = `${currentPath}.${key}`
    if (sought.has(key)) found.push({ key, path: nextPath })
    collectKeyPaths(nested, sought, nextPath, found)
  }
  return found
}

function validateAnsweredValue(response, question, responsePath) {
  const issues = []
  const valuePath = `${responsePath}.value`
  const { value } = response
  if (question.responseType === 'MULTI_EVENT_CANDIDATE') {
    issues.push(issue('BODY_EVENT_SCALAR_FORBIDDEN', 'BODY_EVENT_SEPARATE_CONTRACT', valuePath, 'Body regions must use bodyRegionEvents.'))
  } else if (question.responseType === 'OPTIONAL_TEXT') {
    if (typeof value !== 'string') issues.push(issue('ANSWER_TYPE_INVALID', 'REGISTERED_RESPONSE_TYPE', valuePath, `${question.questionId} requires string.`))
    else if (value.length > question.max) issues.push(issue('ANSWER_ABOVE_MAX', 'REGISTERED_MAXIMUM', valuePath, `${question.questionId} exceeds ${question.max}.`))
  } else if (question.responseType === 'ENUM' || question.responseType === 'ENUM_CANDIDATE') {
    const allowed = new Set((question.anchors ?? []).map((anchor) => anchor.value))
    if (typeof value !== 'string' || !allowed.has(value)) {
      const code = question.questionId === 'ASDC-SUP-01' ? 'SUPPORT_VALUE_INVALID' : 'ANSWER_ENUM_INVALID'
      issues.push(issue(code, 'REGISTERED_ENUM', valuePath, `${question.questionId} value is not registered.`))
    }
  } else if (typeof value !== 'number' || !Number.isFinite(value)) {
    issues.push(issue('ANSWER_TYPE_INVALID', 'REGISTERED_RESPONSE_TYPE', valuePath, `${question.questionId} requires finite number.`))
  } else {
    if (question.responseType === 'INTEGER_MINUTES' && !Number.isInteger(value)) {
      issues.push(issue('ANSWER_INTEGER_REQUIRED', 'REGISTERED_INTEGER', valuePath, `${question.questionId} requires integer.`))
    }
    if (typeof question.min === 'number' && value < question.min) {
      issues.push(issue('ANSWER_BELOW_MIN', 'REGISTERED_MINIMUM', valuePath, `${question.questionId} is below ${question.min}.`))
    }
    if (typeof question.max === 'number' && value > question.max) {
      issues.push(issue('ANSWER_ABOVE_MAX', 'REGISTERED_MAXIMUM', valuePath, `${question.questionId} exceeds ${question.max}.`))
    }
    if (typeof question.step === 'number') {
      const base = typeof question.min === 'number' ? question.min : 0
      const steps = (value - base) / question.step
      if (Math.abs(steps - Math.round(steps)) > Number.EPSILON) {
        issues.push(issue('ANSWER_STEP_INVALID', 'REGISTERED_STEP', valuePath, `${question.questionId} does not match step ${question.step}.`))
      }
    }
  }
  return issues
}

function validateResponses(responses, registry, options = {}) {
  const issues = []
  const questionById = new Map(registry.questions.map((entry) => [entry.questionId, entry]))
  const seenQuestions = new Set()
  for (const [index, response] of (responses ?? []).entries()) {
    const responsePath = `${options.path ?? '$.responses'}[${index}]`
    if (!response || typeof response !== 'object') continue
    if (seenQuestions.has(response.questionId)) {
      issues.push(issue('DUPLICATE_QUESTION_RESPONSE', 'ONE_RESPONSE_PER_QUESTION', `${responsePath}.questionId`, `Duplicate ${response.questionId}.`))
    }
    seenQuestions.add(response.questionId)
    const hasValue = Object.hasOwn(response, 'value')
    const hasMissing = Object.hasOwn(response, 'missingCode')
    if (hasValue && hasMissing) {
      issues.push(issue('RESPONSE_STATE_CONFLICT', 'ANSWERED_XOR_MISSING', responsePath, 'value and missingCode cannot coexist.'))
      continue
    }
    if (response.responseState === 'ANSWERED' && !hasValue) {
      issues.push(issue('ANSWER_VALUE_REQUIRED', 'ANSWERED_REQUIRES_VALUE', responsePath, 'ANSWERED requires value.'))
    }
    if (response.responseState === 'MISSING' && !hasMissing) {
      issues.push(issue('MISSING_CODE_REQUIRED', 'MISSING_REQUIRES_CODE', responsePath, 'MISSING requires missingCode.'))
    }
    const question = questionById.get(response.questionId)
    if (!question) {
      issues.push(issue('UNKNOWN_QUESTION', 'MASTER_REGISTRY_QUESTION', `${responsePath}.questionId`, `Unknown ${response.questionId}.`))
      continue
    }
    if (question.fieldName !== response.fieldName) {
      issues.push(issue('QUESTION_FIELD_MISMATCH', 'MASTER_REGISTRY_PAIR', `${responsePath}.fieldName`, `Expected ${question.fieldName}.`))
    }
    if (options.questionnaireVersion && question.questionnaireVersion !== options.questionnaireVersion) {
      issues.push(issue('QUESTIONNAIRE_PAIR_MISMATCH', 'MASTER_REGISTRY_QUESTIONNAIRE', `${responsePath}.questionId`, `${response.questionId} is not in ${options.questionnaireVersion}.`))
    }
    if (options.operationalOnly === true && question.operationalEvent !== true) {
      issues.push(issue('NON_SUPPORT_QUESTION_IN_SUPPORT', 'SUPPORT_QUESTIONS_ONLY', `${responsePath}.questionId`, `${response.questionId} is not operational.`))
    }
    if (options.operationalOnly === false && question.operationalEvent === true) {
      issues.push(issue('SUPPORT_QUESTION_IN_DAILY', 'SUPPORT_CONTRACT_SEPARATION', `${responsePath}.questionId`, `${response.questionId} belongs in support response.`))
    }
    if (response.responseState === 'MISSING' && hasMissing && !question.missingCodes.includes(response.missingCode)) {
      issues.push(issue('MISSING_CODE_NOT_ALLOWED', 'REGISTERED_MISSING_CODE', `${responsePath}.missingCode`, `${response.missingCode} is not allowed.`))
    }
    if (response.responseState === 'ANSWERED' && hasValue) {
      issues.push(...validateAnsweredValue(response, question, responsePath))
    }
  }
  return issues
}

function validateBodyRegionEvents(events, registry, basePath = '$.bodyRegionEvents') {
  const issues = []
  const question = registry.questions.find((entry) => entry.questionId === 'ASDC-PHY-02')
  if (!question || question.fieldName !== 'body_region_events') {
    return [issue('BODY_REGISTRY_PAIR_MISSING', 'MASTER_REGISTRY_PAIR', basePath, 'ASDC-PHY-02 pair unavailable.')]
  }
  const seenIds = new Set()
  const seenRegions = new Set()
  for (const [index, event] of (events ?? []).entries()) {
    const eventPath = `${basePath}[${index}]`
    if (!event || typeof event !== 'object') continue
    if (seenIds.has(event.eventId)) issues.push(issue('DUPLICATE_BODY_EVENT_ID', 'UNIQUE_BODY_EVENT_ID', `${eventPath}.eventId`, `Duplicate ${event.eventId}.`))
    seenIds.add(event.eventId)
    if (event.questionId !== question.questionId || event.fieldName !== question.fieldName) {
      issues.push(issue('BODY_QUESTION_FIELD_MISMATCH', 'MASTER_REGISTRY_PAIR', eventPath, 'Body event pair mismatch.'))
    }
    if (event.responseState === 'ANSWERED') {
      const regionIdentity = `${event.regionCode}|${event.laterality}`
      if (seenRegions.has(regionIdentity)) issues.push(issue('DUPLICATE_BODY_REGION', 'UNIQUE_BODY_REGION_LATERALITY', eventPath, `Duplicate ${regionIdentity}.`))
      seenRegions.add(regionIdentity)
      issues.push(issue('BODY_REGION_CODE_NOT_APPROVED', 'ABR_DICT_CLOSED_ENUM', `${eventPath}.regionCode`, `${event.regionCode} is not approved in ABR-DICT-0.1.`))
    }
    if (event.responseState === 'MISSING' && !question.missingCodes.includes(event.missingCode)) {
      issues.push(issue('MISSING_CODE_NOT_ALLOWED', 'REGISTERED_MISSING_CODE', `${eventPath}.missingCode`, `${event.missingCode} is not allowed.`))
    }
  }
  return issues
}

function validateContractMetadata(document) {
  const issues = []
  if (document?.contractId !== undefined && document.contractId !== 'ACRDC-001') {
    issues.push(issue('CONTRACT_ID_INVALID', 'ACRDC_IDENTITY', '$.contractId', 'contractId must be ACRDC-001.'))
  }
  if (document?.contractVersion !== undefined && document.contractVersion !== 'ACRDC-0.1-DRAFT') {
    issues.push(issue('CONTRACT_VERSION_INVALID', 'ACRDC_VERSION', '$.contractVersion', 'contractVersion mismatch.'))
  }
  if (document?.registryVersion !== undefined && document.registryVersion !== 'AMR-1.0-DRAFT') {
    issues.push(issue('REGISTRY_VERSION_INVALID', 'MASTER_REGISTRY_VERSION', '$.registryVersion', 'registryVersion mismatch.'))
  }
  if (document?.questionnaireVersion !== undefined && !['ASDC-Q-0.1', 'APEX-Q-0.1'].includes(document.questionnaireVersion)) {
    issues.push(issue('QUESTIONNAIRE_VERSION_INVALID', 'REGISTERED_QUESTIONNAIRE_VERSION', '$.questionnaireVersion', 'questionnaireVersion mismatch.'))
  }
  if (document?.idempotencyKey !== undefined && (typeof document.idempotencyKey !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._:-]{15,127}$/.test(document.idempotencyKey))) {
    issues.push(issue('IDEMPOTENCY_KEY_INVALID', 'IDEMPOTENCY_KEY_FORMAT', '$.idempotencyKey', 'idempotencyKey must be 16-128 restricted characters.'))
  }
  return issues
}

function validateClosedTopLevel(document, source) {
  const definitionByKind = {
    CLIENT_SUBMISSION: 'clientSubmission',
    SUPPORT_RESPONSE_DRAFT: 'supportResponseDraft',
    SERVER_RECORD: 'serverRecord',
    BODY_REGION_EVENT_DRAFT: document?.responseState === 'MISSING' ? 'bodyRegionMissing' : 'bodyRegionAnswered',
    STAFF_SUPPORT_PROCESSING_RECORD: 'staffSupportProcessingRecord',
  }
  const definition = source.$defs?.[definitionByKind[document?.kind]]
  if (!definition?.properties || !document || typeof document !== 'object') return []
  const allowed = new Set(Object.keys(definition.properties))
  return Object.keys(document)
    .filter((key) => !allowed.has(key))
    .map((key) => issue('UNKNOWN_PROPERTY', 'CLOSED_OBJECT', `$.${key}`, `Unknown property ${key}.`))
}

function validatePayloadSemantics(payload, registry, basePath = '$') {
  const issues = [...validateContractMetadata(payload)]
  if (payload?.kind === 'CLIENT_SUBMISSION') {
    issues.push(...validateResponses(payload.responses, registry, { questionnaireVersion: payload.questionnaireVersion, operationalOnly: false, path: `${basePath}.responses` }))
    issues.push(...validateBodyRegionEvents(payload.bodyRegionEvents, registry, `${basePath}.bodyRegionEvents`))
  } else if (payload?.kind === 'SUPPORT_RESPONSE_DRAFT') {
    issues.push(...validateResponses(payload.responses, registry, { questionnaireVersion: payload.questionnaireVersion, operationalOnly: true, path: `${basePath}.responses` }))
    const support = payload.responses?.find((entry) => entry.questionId === 'ASDC-SUP-01')
    if (!support || support.fieldName !== 'support_request_status' || support.responseState !== 'ANSWERED' || !['YES', 'NO', 'UNSURE'].includes(support.value)) {
      issues.push(issue('SUPPORT_STATUS_REQUIRED', 'SUPPORT_RESPONSE_REQUIRED', `${basePath}.responses`, 'Support status must be ANSWERED YES, NO, or UNSURE.'))
    }
  } else if (payload?.kind === 'BODY_REGION_EVENT_DRAFT') {
    issues.push(...validateBodyRegionEvents([payload], registry, basePath))
  }
  return issues
}

function validateServerRecord(document, registry) {
  const issues = [...validateContractMetadata(document)]
  if (!document.serverVerification || typeof document.serverVerification !== 'object') {
    issues.push(issue('SERVER_VERIFICATION_REQUIRED', 'SERVER_VERIFICATION_OBJECT', '$.serverVerification', 'Server verification is required.'))
  } else {
    const requiredTrue = ['authenticationVerified', 'actorRoleVerified', 'approvalStatusVerified', 'projectMembershipVerified', 'serviceConsentVerified']
    for (const field of requiredTrue) {
      if (!Object.hasOwn(document.serverVerification, field)) {
        issues.push(issue('SERVER_VERIFICATION_FIELD_REQUIRED', 'SERVER_VERIFICATION_COMPLETE', `$.serverVerification.${field}`, `${field} is required.`))
      } else if (document.serverVerification[field] !== true) {
        issues.push(issue('SERVER_VERIFICATION_NOT_TRUE', 'SERVER_VERIFICATION_TRUE', `$.serverVerification.${field}`, `${field} must be true.`))
      }
    }
    for (const field of ['serviceConsentVersion', 'verificationPerformedAt']) {
      if (!Object.hasOwn(document.serverVerification, field)) {
        issues.push(issue('SERVER_VERIFICATION_FIELD_REQUIRED', 'SERVER_VERIFICATION_COMPLETE', `$.serverVerification.${field}`, `${field} is required.`))
      }
    }
  }
  if (document.clientPayload) {
    if (document.verifiedProjectId !== document.clientPayload.requestedProjectId) {
      issues.push(issue('VERIFIED_PROJECT_MISMATCH', 'SERVER_PROJECT_VERIFICATION', '$.verifiedProjectId', 'Verified project must match the request claim after verification.'))
    }
    issues.push(...validatePayloadSemantics(document.clientPayload, registry, '$.clientPayload'))
  }
  return issues
}

function mapSchemaIssue(entry) {
  const pathValue = entry.instancePath || '$'
  if (entry.keyword === 'additionalProperties') {
    return issue('SCHEMA_BRANCH_UNKNOWN_PROPERTY', 'SCHEMA_BRANCH_CLOSED_OBJECT', `${pathValue}.${entry.params.additionalProperty}`, `Unknown property ${entry.params.additionalProperty}.`)
  }
  if (entry.keyword === 'required') return issue('REQUIRED_FIELD_MISSING', 'SCHEMA_REQUIRED', `${pathValue}.${entry.params.missingProperty}`, `${entry.params.missingProperty} is required.`)
  if (entry.keyword === 'type') return issue('SCHEMA_TYPE_INVALID', 'SCHEMA_TYPE', pathValue, entry.message)
  if (entry.keyword === 'const') return issue('SCHEMA_CONST_INVALID', 'SCHEMA_CONST', pathValue, entry.message)
  if (entry.keyword === 'enum') return issue('SCHEMA_ENUM_INVALID', 'SCHEMA_ENUM', pathValue, entry.message)
  if (entry.keyword === 'pattern' || entry.keyword === 'minLength' || entry.keyword === 'maxLength') return issue('SCHEMA_STRING_INVALID', 'SCHEMA_STRING', pathValue, entry.message)
  if (entry.keyword === 'minimum') return issue('ANSWER_BELOW_MIN', 'SCHEMA_MINIMUM', pathValue, entry.message)
  if (entry.keyword === 'maximum') return issue('ANSWER_ABOVE_MAX', 'SCHEMA_MAXIMUM', pathValue, entry.message)
  if (entry.keyword === 'oneOf') return issue('SCHEMA_ONE_OF', 'SCHEMA_UNION', pathValue, entry.message)
  if (entry.keyword === 'not') return issue('BODY_REGION_CODE_NOT_APPROVED', 'ABR_DICT_CLOSED_ENUM', pathValue, 'No approved ABR-DICT-0.1 region codes are published.')
  return issue('SCHEMA_INVALID', `SCHEMA_${entry.keyword.toUpperCase()}`, pathValue, entry.message)
}

function uniqueIssues(issues) {
  const seen = new Set()
  return issues.filter((entry) => {
    const key = `${entry.code}|${entry.rule}|${entry.path}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function selectPrimaryIssue(issues) {
  return issues.map((entry, index) => ({ entry, index, priority: ISSUE_PRIORITY.get(entry.code) ?? 10 }))
    .sort((a, b) => a.priority - b.priority || a.index - b.index)[0]?.entry ?? null
}

export function validateRuntimeContractDocument(document, source, registry) {
  const issues = [...validateClosedTopLevel(document, source)]
  const policy = source['x-actorology']
  const payload = document?.kind === 'SERVER_RECORD' ? document.clientPayload : document
  if (payload?.kind === 'CLIENT_SUBMISSION' || payload?.kind === 'SUPPORT_RESPONSE_DRAFT') {
    const clientForbidden = new Set(policy.clientForbiddenAuthorityFields)
    for (const found of collectKeyPaths(payload, clientForbidden)) {
      const code = found.key === 'productionReadable' ? 'AUTHORITY_POLICY_MUTATION' : 'CLIENT_SERVER_FIELD_FORBIDDEN'
      const rule = found.key === 'productionReadable' ? 'AUTHORITY_MATRIX_IMMUTABLE' : 'CLIENT_FIELD_AUTHORITY'
      issues.push(issue(code, rule, found.path, `${found.key} is not client writable.`))
    }
  }
  for (const found of collectKeyPaths(document, new Set(policy.prohibitedOutcomeFields))) {
    issues.push(issue('PROHIBITED_OUTCOME_FIELD', 'NO_SCORE_RISK_PREDICTION', found.path, `${found.key} is prohibited.`))
  }
  for (const found of collectKeyPaths(document, new Set(policy.prohibitedClinicalFields))) {
    issues.push(issue('PROHIBITED_CLINICAL_FIELD', 'NO_CLINICAL_OR_ELIGIBILITY_FIELD', found.path, `${found.key} is prohibited.`))
  }
  if (document?.kind === 'SERVER_RECORD') issues.push(...validateServerRecord(document, registry))
  else issues.push(...validatePayloadSemantics(document, registry))

  const schemaValidator = createSchemaValidator(source)
  if (!schemaValidator(document)) issues.push(...(schemaValidator.errors ?? []).map(mapSchemaIssue))
  const deduped = uniqueIssues(issues)
  const primaryIssue = selectPrimaryIssue(deduped)
  return { ok: deduped.length === 0, issues: deduped, primaryIssue, errors: deduped.map((entry) => `${entry.code} (${entry.rule}) ${entry.path}: ${entry.message}`) }
}

export function deriveIdempotencyScope(document) {
  if (document?.kind !== 'SERVER_RECORD' || !document.clientPayload) return null
  return [
    document.authenticatedActorId,
    document.verifiedProjectId,
    document.clientPayload.productionDayKey,
    document.clientPayload.questionnaireVersion,
    document.clientPayload.idempotencyKey,
  ].join('|')
}

function walkObjectSchemas(value, currentPath = '$', errors = []) {
  if (Array.isArray(value)) {
    value.forEach((entry, index) => walkObjectSchemas(entry, `${currentPath}[${index}]`, errors))
    return errors
  }
  if (!value || typeof value !== 'object') return errors
  const isObjectSchema = value.type === 'object' || Object.hasOwn(value, 'properties')
  if (isObjectSchema && value.additionalProperties !== false) errors.push(`${currentPath} does not reject additionalProperties.`)
  for (const [key, nested] of Object.entries(value)) walkObjectSchemas(nested, `${currentPath}.${key}`, errors)
  return errors
}

export function validateSchemaSafety(source) {
  const errors = walkObjectSchemas(source)
  const policy = source['x-actorology']
  if (policy?.contractId !== 'ACRDC-001') errors.push('contractId must be ACRDC-001.')
  if (policy?.contractVersion !== 'ACRDC-0.1-DRAFT') errors.push('contractVersion must be ACRDC-0.1-DRAFT.')
  const falseFlags = [
    'runtimeIntegrationAuthorized', 'firestoreWriteAuthorized', 'endpointIntegrationAuthorized', 'migrationAuthorized',
    'productionDataAuthorized', 'runtimeReadAuthorized', 'runtimeWriteAuthorized', 'firestoreMigrationAuthorized',
    'productionDeploymentAuthorized', 'compositeAuthorized', 'predictionAuthorized',
  ]
  for (const flag of falseFlags) if (policy?.[flag] !== false) errors.push(`${flag} must be false.`)
  const matrixFields = ['clientWritable', 'serverOwned', 'actorReadable', 'actorCrossUserReadable', 'teamChiuProjectScopedReadable', 'productionReadable', 'researchReadableWithSeparateConsent', 'privacyClass']
  for (const entry of policy?.authorityMatrix ?? []) {
    for (const field of matrixFields) if (!Object.hasOwn(entry, field)) errors.push(`${entry.field} authority matrix lacks ${field}.`)
    if (entry.actorCrossUserReadable !== false) errors.push(`${entry.field} cross-user read must be false.`)
  }
  const serverOwned = ['recordId', 'authenticatedActorId', 'verifiedProjectId', 'receivedAt', 'authenticationVerified', 'actorRoleVerified', 'approvalStatusVerified', 'projectMembershipVerified', 'serviceConsentVerified', 'serviceConsentVersion', 'verificationPerformedAt', 'staffProcessingState']
  const matrix = new Map((policy?.authorityMatrix ?? []).map((entry) => [entry.field, entry]))
  for (const field of serverOwned) {
    if (matrix.get(field)?.clientWritable !== false || matrix.get(field)?.serverOwned !== true) errors.push(`${field} must be explicitly server-owned.`)
  }
  for (const field of ['responses', 'bodyRegionEvents', 'support_request_status', 'support_request_note']) {
    if (matrix.get(field)?.productionReadable !== false) errors.push(`${field} production read must be false.`)
  }
  if (policy?.bodyRegionPolicy?.approvedRegionCodes?.length !== 0) errors.push('ABR code list must remain empty until approved codes are published.')
  if (policy?.bodyRegionPolicy?.inventedCodesAuthorized !== false) errors.push('Invented body codes must be unauthorized.')
  if (policy?.supportPolicy?.scoreRiskPredictionInput !== false) errors.push('Support responses cannot feed score, risk, or prediction.')
  if (source.$defs?.supportResponseDraft?.properties?.responses?.maxItems !== 3) errors.push('Support response maximum must be three registered operational responses.')
  if (source.$defs?.serverVerification?.additionalProperties !== false) errors.push('Server verification must be closed.')
  for (const field of ['authenticationVerified', 'actorRoleVerified', 'approvalStatusVerified', 'projectMembershipVerified', 'serviceConsentVerified']) {
    if (source.$defs?.serverVerification?.properties?.[field]?.const !== true) errors.push(`${field} must be const true.`)
  }
  return errors
}

export function validateRegistryCompatibility(source, registry) {
  const errors = []
  const policy = source['x-actorology']
  if (policy.registryId !== registry.metadata.registryId) errors.push('Registry ID drift.')
  if (policy.registryVersion !== registry.metadata.masterRegistryVersion) errors.push('Registry version drift.')
  const pairs = registry.questions.map((entry) => `${entry.questionId}|${entry.fieldName}`)
  if (new Set(pairs).size !== pairs.length) errors.push('Registry Question–Field pairs are not unique.')
  const missingCodes = new Set(registry.missingCodes.map((entry) => entry.code))
  for (const question of registry.questions) {
    if (!SUPPORTED_RESPONSE_TYPES.has(question.responseType)) errors.push(`Unsupported response type ${question.responseType} for ${question.questionId}.`)
    if (!question.missingCodes.every((code) => missingCodes.has(code))) errors.push(`Missing-code drift for ${question.questionId}.`)
    if (question.scoreInput !== false || question.requiredForScore !== false || question.predictionFeature !== false) errors.push(`Prohibited scoring or prediction authority on ${question.questionId}.`)
    if (question.productionVisible !== false) errors.push(`Production visibility enabled on ${question.questionId}.`)
  }
  const support = registry.questions.find((entry) => entry.questionId === 'ASDC-SUP-01')
  if (JSON.stringify((support?.anchors ?? []).map((entry) => entry.value)) !== JSON.stringify(['YES', 'NO', 'UNSURE'])) errors.push('Support values must be YES, NO, UNSURE.')
  const bodyVersion = registry.versions.find((entry) => entry.domain === 'BODY_REGION_DICTIONARY')
  if (bodyVersion?.version !== 'ABR-DICT-0.1') errors.push('Body region dictionary version drift.')
  if (registry.metadata.runtimeMigrationAuthorized !== false) errors.push('Registry runtime migration must remain unauthorized.')
  if (registry.metadata.compositeAuthorized !== false || registry.metadata.predictionAuthorized !== false) errors.push('Registry composite and prediction authority must remain false.')
  return errors
}

export async function listFixtureFiles(disposition) {
  const directory = path.join(fixtureRoot, disposition)
  const names = (await readdir(directory)).filter((name) => name.endsWith('.json')).sort()
  return names.map((name) => path.join(directory, name))
}

export async function readFixture(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'))
}

export function relativeToRoot(filePath) {
  return path.relative(root, filePath).replaceAll(path.sep, '/')
}
