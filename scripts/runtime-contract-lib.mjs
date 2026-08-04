import { readFile, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import Ajv2020 from 'ajv/dist/2020.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

export const contractSourcePath = path.join(
  root,
  'shared',
  'runtime-data-contract',
  'canonical-runtime-data-contract.v0.1.schema.json',
)
export const registrySourcePath = path.join(
  root,
  'shared',
  'measurement-registry',
  'master-registry.json',
)
export const fixtureRoot = path.join(root, 'shared', 'runtime-data-contract', 'fixtures')

const SUPPORTED_RESPONSE_TYPES = new Set([
  'INTEGER_MINUTES',
  'ORDINAL_1_5_CANDIDATE',
  'NUMERIC_RATING_0_10',
  'ENUM',
  'ENUM_CANDIDATE',
  'OPTIONAL_TEXT',
  'MULTI_EVENT_CANDIDATE',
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

function collectKeyPaths(value, sought, currentPath = '$', found = []) {
  if (Array.isArray(value)) {
    value.forEach((entry, index) => collectKeyPaths(entry, sought, `${currentPath}[${index}]`, found))
    return found
  }
  if (!value || typeof value !== 'object') return found
  for (const [key, nested] of Object.entries(value)) {
    const nextPath = `${currentPath}.${key}`
    if (sought.has(key)) found.push(nextPath)
    collectKeyPaths(nested, sought, nextPath, found)
  }
  return found
}

function validateAnsweredValue(response, question) {
  const { value } = response
  if (question.responseType === 'MULTI_EVENT_CANDIDATE') {
    return 'MULTI_EVENT_CANDIDATE must use bodyRegionEvents rather than a scalar ANSWERED response.'
  }
  if (question.responseType === 'OPTIONAL_TEXT') {
    if (typeof value !== 'string') return `${question.questionId} requires a string value.`
    if (value.length > question.max) return `${question.questionId} exceeds max length ${question.max}.`
    return null
  }
  if (question.responseType === 'ENUM' || question.responseType === 'ENUM_CANDIDATE') {
    const allowed = new Set((question.anchors ?? []).map((anchor) => anchor.value))
    if (typeof value !== 'string' || !allowed.has(value)) {
      return `${question.questionId} value is not a registered anchor.`
    }
    return null
  }
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return `${question.questionId} requires a finite numeric value.`
  }
  if (question.responseType === 'INTEGER_MINUTES' && !Number.isInteger(value)) {
    return `${question.questionId} requires an integer value.`
  }
  if (typeof question.min === 'number' && value < question.min) {
    return `${question.questionId} is below min ${question.min}.`
  }
  if (typeof question.max === 'number' && value > question.max) {
    return `${question.questionId} exceeds max ${question.max}.`
  }
  if (typeof question.step === 'number') {
    const base = typeof question.min === 'number' ? question.min : 0
    const steps = (value - base) / question.step
    if (Math.abs(steps - Math.round(steps)) > Number.EPSILON) {
      return `${question.questionId} does not match step ${question.step}.`
    }
  }
  return null
}

function validateResponses(responses, registry, options) {
  const errors = []
  const questionById = new Map(registry.questions.map((entry) => [entry.questionId, entry]))
  const seen = new Set()
  for (const response of responses ?? []) {
    const pair = `${response.questionId}|${response.fieldName}`
    if (seen.has(pair)) errors.push(`Duplicate response pair ${pair}.`)
    seen.add(pair)

    const question = questionById.get(response.questionId)
    if (!question) {
      errors.push(`Unknown registry question ${response.questionId}.`)
      continue
    }
    if (question.fieldName !== response.fieldName) {
      errors.push(`Registry pair mismatch for ${response.questionId}: expected ${question.fieldName}.`)
    }
    if (options.questionnaireVersion && question.questionnaireVersion !== options.questionnaireVersion) {
      errors.push(`${response.questionId} does not belong to ${options.questionnaireVersion}.`)
    }
    if (options.operationalOnly === true && question.operationalEvent !== true) {
      errors.push(`${response.questionId} is not an operational support question.`)
    }
    if (options.operationalOnly === false && question.operationalEvent === true) {
      errors.push(`${response.questionId} must use the independent support request contract.`)
    }
    if (response.responseState === 'MISSING') {
      if (!question.missingCodes.includes(response.missingCode)) {
        errors.push(`${response.missingCode} is not allowed for ${response.questionId}.`)
      }
    } else if (response.responseState === 'ANSWERED') {
      const valueError = validateAnsweredValue(response, question)
      if (valueError) errors.push(valueError)
    }
  }
  return errors
}

function validateBodyRegionEvents(events, registry) {
  const errors = []
  const question = registry.questions.find((entry) => entry.questionId === 'ASDC-PHY-02')
  if (!question || question.fieldName !== 'body_region_events') {
    return ['Registry body-region Question–Field pair is unavailable.']
  }
  const seenIds = new Set()
  for (const event of events ?? []) {
    if (seenIds.has(event.eventId)) errors.push(`Duplicate body region eventId ${event.eventId}.`)
    seenIds.add(event.eventId)
    if (event.questionId !== question.questionId || event.fieldName !== question.fieldName) {
      errors.push('Body region event does not resolve to ASDC-PHY-02|body_region_events.')
    }
    if (event.responseState === 'MISSING' && !question.missingCodes.includes(event.missingCode)) {
      errors.push(`${event.missingCode} is not allowed for ASDC-PHY-02.`)
    }
  }
  return errors
}

function validatePayloadSemantics(payload, registry) {
  if (payload.kind === 'CLIENT_SUBMISSION') {
    return [
      ...validateResponses(payload.responses, registry, {
        questionnaireVersion: payload.questionnaireVersion,
        operationalOnly: false,
      }),
      ...validateBodyRegionEvents(payload.bodyRegionEvents, registry),
    ]
  }
  if (payload.kind === 'DIRECT_SUPPORT_REQUEST_DRAFT') {
    const errors = validateResponses(payload.responses, registry, { operationalOnly: true })
    const request = payload.responses?.find((entry) => entry.questionId === 'ASDC-SUP-01')
    if (!request || request.fieldName !== 'support_request_status' || request.responseState !== 'ANSWERED' || request.value !== 'YES') {
      errors.push('Direct support request must contain ANSWERED YES for ASDC-SUP-01|support_request_status.')
    }
    return errors
  }
  if (payload.kind === 'BODY_REGION_EVENT_DRAFT') {
    return validateBodyRegionEvents([payload], registry)
  }
  return []
}

export function validateRuntimeContractDocument(document, source, registry) {
  const schemaValidator = createSchemaValidator(source)
  const errors = []
  if (!schemaValidator(document)) {
    errors.push(...(schemaValidator.errors ?? []).map((entry) => `schema ${entry.instancePath || '$'} ${entry.message}`))
  }

  const policy = source['x-actorology']
  const prohibited = new Set(policy.prohibitedOutcomeFields)
  const prohibitedPaths = collectKeyPaths(document, prohibited)
  errors.push(...prohibitedPaths.map((entry) => `Prohibited outcome field at ${entry}.`))

  const payload = document.kind === 'SERVER_RECORD' ? document.clientPayload : document
  if (payload?.kind === 'CLIENT_SUBMISSION' || payload?.kind === 'DIRECT_SUPPORT_REQUEST_DRAFT') {
    const clientForbidden = new Set(policy.clientForbiddenAuthorityFields)
    const forbiddenPaths = collectKeyPaths(payload, clientForbidden)
    errors.push(...forbiddenPaths.map((entry) => `Client payload contains server-owned field at ${entry}.`))
  }

  if (document.kind === 'SERVER_RECORD' && document.clientPayload) {
    if (document.projectId !== document.clientPayload.requestedProjectId) {
      errors.push('Server projectId must equal the verified requestedProjectId claim.')
    }
    errors.push(...validatePayloadSemantics(document.clientPayload, registry))
  } else {
    errors.push(...validatePayloadSemantics(document, registry))
  }
  return { ok: errors.length === 0, errors }
}

function walkObjectSchemas(value, currentPath = '$', errors = []) {
  if (Array.isArray(value)) {
    value.forEach((entry, index) => walkObjectSchemas(entry, `${currentPath}[${index}]`, errors))
    return errors
  }
  if (!value || typeof value !== 'object') return errors
  const isObjectSchema = value.type === 'object' || Object.hasOwn(value, 'properties')
  if (isObjectSchema && value.additionalProperties !== false) {
    errors.push(`${currentPath} does not reject additionalProperties.`)
  }
  for (const [key, nested] of Object.entries(value)) {
    walkObjectSchemas(nested, `${currentPath}.${key}`, errors)
  }
  return errors
}

export function validateSchemaSafety(source) {
  const errors = walkObjectSchemas(source)
  const policy = source['x-actorology']
  const falseFlags = [
    'runtimeIntegrationAuthorized',
    'firestoreWriteAuthorized',
    'endpointIntegrationAuthorized',
    'migrationAuthorized',
    'productionDataAuthorized',
  ]
  for (const flag of falseFlags) {
    if (policy?.[flag] !== false) errors.push(`${flag} must be false.`)
  }
  const serverOwned = new Set(['actorId', 'projectId', 'consentVerified', 'membershipVerified', 'receivedAt', 'recordId'])
  const authorityByField = new Map((policy?.authorityMatrix ?? []).map((entry) => [entry.field, entry]))
  for (const field of serverOwned) {
    if (authorityByField.get(field)?.clientWritable !== false) {
      errors.push(`${field} must be explicitly server-owned.`)
    }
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
    if (!SUPPORTED_RESPONSE_TYPES.has(question.responseType)) {
      errors.push(`Unsupported response type ${question.responseType} for ${question.questionId}.`)
    }
    if (!question.missingCodes.every((code) => missingCodes.has(code))) {
      errors.push(`Missing-code reference drift for ${question.questionId}.`)
    }
    if (question.scoreInput !== false || question.requiredForScore !== false || question.predictionFeature !== false) {
      errors.push(`Prohibited scoring or prediction authority on ${question.questionId}.`)
    }
    if (question.productionVisible !== false) errors.push(`Production visibility enabled on ${question.questionId}.`)
  }
  if (registry.metadata.runtimeMigrationAuthorized !== false) errors.push('Registry runtime migration must remain unauthorized.')
  if (registry.metadata.compositeAuthorized !== false || registry.metadata.predictionAuthorized !== false) {
    errors.push('Registry composite and prediction authority must remain false.')
  }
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
