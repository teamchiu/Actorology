import { readFile, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { createQuestionnaireViewModel, validateFrozenAdapterSources } from '../shared/runtime-read-adapter/questionnaire-read-adapter.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const readAdapterContractPath = path.join(root, 'shared', 'runtime-read-adapter', 'runtime-read-adapter.v0.1.json')
export const readAdapterFixtureRoot = path.join(root, 'shared', 'runtime-read-adapter', 'fixtures')
export const frozenPaths = {
  registry: path.join(root, 'shared', 'measurement-registry', 'master-registry.json'),
  runtimeContract: path.join(root, 'shared', 'runtime-data-contract', 'canonical-runtime-data-contract.v0.1.schema.json'),
  definition: path.join(root, 'shared', 'questionnaire-definition', 'questionnaire-definition.v0.1.json'),
}

async function readJson(filePath) { return JSON.parse(await readFile(filePath, 'utf8')) }
export async function loadReadAdapterSources() {
  const [contract, registry, runtimeContract, definition] = await Promise.all([
    readJson(readAdapterContractPath), readJson(frozenPaths.registry), readJson(frozenPaths.runtimeContract), readJson(frozenPaths.definition),
  ])
  return { contract, registry, runtimeContract, definition }
}

const requiredKinds = [
  'QuestionnaireReadAdapter', 'QuestionnaireViewModel', 'SectionViewModel', 'QuestionViewModel', 'ControlViewModel',
  'MissingOptionViewModel', 'AccessibilityViewModel', 'CompletionViewModel', 'BlockedStateViewModel', 'LocalizationResolution',
]
const falseFlags = [
  'runtimeImportAuthorized', 'runtimeRenderAuthorized', 'firebaseReadAuthorized', 'firebaseWriteAuthorized',
  'submissionAuthorized', 'productionDeploymentAuthorized', 'realUserDataAuthorized', 'compositeAuthorized', 'riskAuthorized', 'predictionAuthorized',
]
const requiredErrors = [
  'UNSUPPORTED_LOCALE', 'QUESTIONNAIRE_NOT_FOUND', 'QUESTION_FIELD_MISMATCH', 'UNKNOWN_QUESTION', 'UNKNOWN_FIELD',
  'INVALID_LOCAL_RESPONSE', 'LOCALIZATION_MISSING', 'SYSTEM_MISSING_EXPOSED', 'BODY_REGION_DICTIONARY_UNAVAILABLE',
  'BODY_REGION_CONTROL_ENABLED', 'PRODUCTION_VISIBILITY_VIOLATION', 'SCORE_HOOK_DETECTED', 'PREDICTION_HOOK_DETECTED',
  'FOCUS_ORDER_INVALID', 'CONTROL_CONTRACT_MISMATCH', 'FROZEN_SOURCE_VERSION_MISMATCH',
]

export async function validateReadAdapterPackage(sources) {
  sources ??= await loadReadAdapterSources()
  const failures = []
  const meta = sources.contract.metadata
  const expected = {
    adapterId: 'ARRA-001', adapterVersion: 'ARRA-0.1-DRAFT', registryId: 'AMR-001', registryVersion: 'AMR-1.0-DRAFT',
    runtimeContractId: 'ACRDC-001', runtimeContractVersion: 'ACRDC-0.1-DRAFT', questionnaireDefinitionId: 'AQD-001',
    questionnaireDefinitionVersion: 'AQD-0.1-DRAFT', morningQuestionnaireVersion: 'ASDC-Q-0.1', exposureQuestionnaireVersion: 'APEX-Q-0.1',
    status: 'DEVELOPMENT_READ_ADAPTER_DRAFT',
  }
  for (const [key, value] of Object.entries(expected)) if (meta[key] !== value) failures.push(`Metadata ${key} must be ${value}.`)
  for (const flag of falseFlags) if (meta[flag] !== false) failures.push(`${flag} must be false.`)
  if (Object.keys(sources.contract).some((key) => /timestamp|createdAt|generatedAt/i.test(key))) failures.push('Nondeterministic timestamp metadata is prohibited.')
  if (!requiredKinds.every((kind) => sources.contract.contractKinds.includes(kind))) failures.push('Required ViewModel contract kind is missing.')
  if (!requiredErrors.every((code) => sources.contract.errorContract.some((entry) => entry.errorCode === code))) failures.push('Required error contract is incomplete.')
  const environment = validateFrozenAdapterSources(sources.contract, sources.registry, sources.runtimeContract, sources.definition)
  failures.push(...environment.issues.map((entry) => `${entry.errorCode}/${entry.rule}: ${entry.path}`))
  failures.push(...await scanPureDependencyBoundary())
  failures.push(...await scanRuntimeConsumerImports())
  return { failures, environment }
}

async function walk(directory) {
  const output = []
  let entries = []
  try { entries = await readdir(directory, { withFileTypes: true }) } catch { return output }
  for (const entry of entries) {
    const full = path.join(directory, entry.name)
    if (entry.isDirectory()) output.push(...await walk(full))
    else output.push(full)
  }
  return output
}

export async function scanPureDependencyBoundary() {
  const implementation = path.join(root, 'shared', 'runtime-read-adapter', 'questionnaire-read-adapter.mjs')
  const text = await readFile(implementation, 'utf8')
  const prohibited = [
    [/\bDate\.now\s*\(/, 'Date.now'], [/\bMath\.random\s*\(/, 'Math.random'], [/\bfetch\s*\(/, 'network fetch'],
    [/\blocalStorage\b/, 'localStorage'], [/\bsessionStorage\b/, 'sessionStorage'], [/\bindexedDB\b/, 'indexedDB'],
    [/\bprocess\.env\b/, 'process.env'], [/from\s+['\"]react['\"]/, 'React'], [/firebase/i, 'Firebase'], [/\bdocument\./, 'DOM API'],
  ]
  return prohibited.filter(([pattern]) => pattern.test(text)).map(([, label]) => `Pure adapter contains prohibited dependency: ${label}.`)
}

export async function scanRuntimeConsumerImports() {
  const candidates = [
    ...await walk(path.join(root, 'src')),
    ...await walk(path.join(root, 'functions', 'src')),
  ].filter((file) => /\.(ts|tsx|js|jsx|mjs)$/.test(file))
    .filter((file) => !file.includes(`${path.sep}__tests__${path.sep}`))
    .filter((file) => !file.includes(`${path.sep}questionnaires${path.sep}runtime-read${path.sep}`))
  const violations = []
  for (const file of candidates) {
    const text = await readFile(file, 'utf8')
    if (/runtime-read-adapter|questionnaireReadAdapter\.generated|questionnaire-read-adapter/.test(text)) violations.push(`Runtime consumer imports read adapter: ${relativePath(file)}.`)
  }
  return violations
}

function findQuestion(definition, questionId) {
  return [...definition.morningQuestionnaire.questions, ...definition.exposureQuestionnaire.questions].find((entry) => entry.questionId === questionId)
}

export function applyReadAdapterMutation(sources, fixture) {
  const copy = structuredClone(sources)
  const mutation = fixture.mutation
  if (!mutation) return copy
  const question = mutation.questionId ? findQuestion(copy.definition, mutation.questionId) : null
  const control = question ? copy.definition.controls.find((entry) => entry.controlId === question.controlId) : null
  switch (mutation.type) {
    case 'BODY_CONTROL_ENABLED': question.runtimeControlEnabled = true; question.answeredResponseAuthorized = true; control.runtimeControlEnabled = true; copy.definition.bodyRegionGuard.runtimeControlEnabled = true; break
    case 'PRODUCTION_VISIBLE': question.productionVisible = true; break
    case 'SCORE_INPUT': question.scoreInput = true; break
    case 'PREDICTION_FEATURE': question.predictionFeature = true; break
    case 'DUPLICATE_FOCUS': question.accessibility.focusOrder = mutation.value; break
    case 'DELETE_LOCALIZATION': delete copy.definition.localization.entries.find((entry) => entry.key === mutation.key)[mutation.locale]; break
    case 'EMPTY_LOCALIZATION': copy.definition.localization.entries.find((entry) => entry.key === mutation.key)[mutation.locale] = ''; break
    case 'CONTROL_RANGE': control.maximum = mutation.value; break
    case 'CONTROL_ENUM': control.allowedValues.push(mutation.value); break
    case 'AMR_VERSION': copy.contract.metadata.registryVersion = mutation.value; break
    case 'ACRDC_VERSION': copy.contract.metadata.runtimeContractVersion = mutation.value; break
    case 'AQD_VERSION': copy.contract.metadata.questionnaireDefinitionVersion = mutation.value; break
    default: throw new Error(`Unknown read-adapter mutation: ${mutation.type}`)
  }
  return copy
}

export function executeReadFixture(fixture, sources) {
  const mutated = applyReadAdapterMutation(sources, fixture)
  return createQuestionnaireViewModel(structuredClone(fixture.input), mutated)
}

export async function listReadFixtureFiles(disposition) {
  const directory = path.join(readAdapterFixtureRoot, disposition)
  const names = (await readdir(directory)).filter((name) => name.endsWith('.json')).sort()
  return names.map((name) => path.join(directory, name))
}
export async function readReadFixture(filePath) { return readJson(filePath) }
export function relativePath(filePath) { return path.relative(root, filePath).replaceAll(path.sep, '/') }
