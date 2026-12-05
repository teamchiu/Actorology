import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const sourcePath = path.join(root, 'shared', 'shadow-compatibility', 'shadow-compatibility.v0.1.json')

export async function readJson(target) { return JSON.parse(await readFile(target, 'utf8')) }
export async function sha256(target) { return createHash('sha256').update(await readFile(target)).digest('hex') }

export async function loadShadowSources() {
  const shadow = await readJson(sourcePath)
  const frozen = {}
  for (const [key, pin] of Object.entries(shadow.frozenSources)) {
    const target = path.join(root, ...pin.path.split('/'))
    frozen[key] = { pin, target, actualSha256: await sha256(target), content: await readJson(target) }
  }
  return { shadow, frozen }
}

function canonicalType(question) {
  if (question.responseType === 'INTEGER_MINUTES') return 'integer'
  if (question.responseType.includes('NUMERIC') || question.responseType.includes('ORDINAL')) return 'number'
  if (question.responseType.includes('EVENT')) return 'body_region_event[]'
  return 'string'
}

export function buildCanonicalInventory({ frozen }) {
  const authority = new Map(frozen.ACRDC.content['x-actorology'].authorityMatrix.map((entry) => [entry.field, entry]))
  const presentations = [
    ...frozen.AQD.content.morningQuestionnaire.questions,
    ...frozen.AQD.content.exposureQuestionnaire.questions,
  ]
  const presentationByQuestion = new Map(presentations.map((entry) => [entry.questionId, entry]))
  return frozen.AMR.content.questions.map((question) => {
    const presentation = presentationByQuestion.get(question.questionId)
    const authorityEntry = authority.get(question.fieldName) || authority.get(question.fieldName === 'body_region_events' ? 'bodyRegionEvents' : question.fieldName)
    return {
      questionId: question.questionId,
      fieldName: question.fieldName,
      type: canonicalType(question),
      range: question.min === undefined ? (question.max === undefined ? 'enum/event contract' : `max ${question.max}`) : `${question.min}..${question.max}`,
      missingCodes: question.missingCodes,
      required: question.requiredForSubmission,
      clientWritable: authorityEntry?.clientWritable ?? true,
      serverOwned: authorityEntry?.serverOwned ?? false,
      productionVisible: question.productionVisible,
      scoreInput: question.scoreInput,
      predictionFeature: question.predictionFeature,
      runtimeAuthorized: Boolean(presentation?.runtimeControlEnabled),
    }
  })
}

export function validateShadowSource({ shadow, frozen }) {
  const errors = []
  const allowedClasses = new Set(shadow.classifications)
  const allowedGates = new Set(shadow.gateStates)
  for (const [key, value] of Object.entries(shadow.metadata)) {
    if (key.endsWith('Authorized') && value !== false) errors.push(`${key} must be false`)
  }
  for (const [key, item] of Object.entries(frozen)) if (item.pin.sha256 !== item.actualSha256) errors.push(`${key} frozen hash drift`)
  for (const entry of shadow.mappingEntries) {
    if (!allowedClasses.has(entry.classification)) errors.push(`unknown classification: ${entry.classification}`)
    if (!allowedGates.has(entry.gateState)) errors.push(`unknown gate state: ${entry.gateState}`)
    if (entry.automaticMigrationAuthorized !== false) errors.push(`automatic mapping enabled: ${entry.legacyField}`)
  }
  if (shadow.fixtureScenarios.length < 25) errors.push('fewer than 25 fixture scenarios')
  if (frozen.AMR.content.questions.length !== 11) errors.push('canonical question count is not 11')
  if (frozen.ACRDC.content['x-actorology'].bodyRegionPolicy.approvedRegionCodes.length !== 0) errors.push('ABR code count changed')
  return errors
}

export function runShadowCandidate(shadow, legacyInput = {}) {
  const present = new Set(Object.keys(legacyInput))
  const considered = shadow.mappingEntries.filter((entry) => entry.legacyField === null || present.has(entry.legacyField) || entry.classification === 'LEGACY_ONLY')
  const byClass = (name) => considered.filter((entry) => entry.classification === name).map((entry) => entry.legacyField ?? entry.canonicalField)
  return {
    legacyAccepted: ['perceivedRecovery','fatigue','mentalTension','energyLevel','focusArea','sceneDemand'].every((key) => present.has(key)),
    canonicalCandidateAccepted: false,
    fieldMatches: byClass('EXACT_COMPATIBLE').concat(byClass('STRUCTURALLY_COMPATIBLE')),
    semanticMatches: byClass('SEMANTIC_REVIEW_REQUIRED'),
    blockedMappings: byClass('BLOCKED_UNSAFE_MAPPING'),
    informationLoss: byClass('INFORMATION_LOSS'),
    legacyOnlyFields: byClass('LEGACY_ONLY'),
    canonicalOnlyFields: byClass('CANONICAL_ONLY'),
    unsafeAutomaticMappings: shadow.mappingEntries.filter((entry) => entry.automaticMigrationAuthorized !== false).map((entry) => entry.legacyField ?? entry.canonicalField),
    shadowCandidate: {
      shadowOnly: true,
      writeAuthorized: false,
      migrationAuthorized: false,
      sourceRecord: 'SYNTHETIC_ONLY',
      proposedMappings: considered.filter((entry) => entry.canonicalField).map(({ legacyField, canonicalField, classification, gateState }) => ({ legacyField, canonicalField, classification, gateState })),
    },
  }
}

export function markdownTable(rows, columns) {
  const clean = (value) => String(value ?? '—').replaceAll('|', '\\|').replaceAll('\n', ' ')
  return `| ${columns.join(' | ')} |\n| ${columns.map(() => '---').join(' | ')} |\n${rows.map((row) => `| ${columns.map((column) => clean(row[column])).join(' | ')} |`).join('\n')}\n`
}

export const limitationNotice = '> Synthetic-only compatibility assessment. No real-user or production data was accessed. Migration, writes, deployment, push, and production use are unauthorized. Legacy composites must not be migrated into the canonical contract.\n\n'
