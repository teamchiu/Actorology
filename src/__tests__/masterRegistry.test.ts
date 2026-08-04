import { describe, expect, it } from 'vitest'
import { masterRegistry as clientRegistry } from '../measurement/masterRegistry.generated'
import { masterRegistry as functionsRegistry } from '../../functions/src/measurement/masterRegistry.generated'

const registry = clientRegistry

function unique(values: readonly string[]) {
  return new Set(values).size === values.length
}

describe('Actorlogy Canonical Master Registry', () => {
  it('master registry metadata is valid', () => {
    expect(registry.metadata).toMatchObject({
      registryId: 'AMR-001',
      masterRegistryVersion: 'AMR-1.0-DRAFT',
      registryStatus: 'DEVELOPMENT_MASTER_DRAFT',
      compositeAuthorized: false,
      predictionAuthorized: false,
      productionIndividualAccessAuthorized: false,
      runtimeMigrationAuthorized: false,
    })
  })

  it('construct IDs are unique', () => {
    expect(unique(registry.constructs.map((entry) => entry.constructId))).toBe(true)
  })

  it('question IDs are unique', () => {
    expect(unique(registry.questions.map((entry) => entry.questionId))).toBe(true)
  })

  it('field names are unique', () => {
    expect(unique(registry.questions.map((entry) => entry.fieldName))).toBe(true)
  })

  it('all questions resolve to a construct', () => {
    const ids = new Set(registry.constructs.map((entry) => entry.constructId))
    expect(registry.questions.every((entry) => ids.has(entry.constructId))).toBe(true)
  })

  it('all questions resolve to registered versions', () => {
    const versions = new Set(registry.versions.map((entry) => entry.version))
    expect(registry.questions.every((entry) => versions.has(entry.questionnaireVersion))).toBe(true)
  })

  it('all missing codes resolve', () => {
    const codes = new Set(registry.missingCodes.map((entry) => entry.code))
    expect(registry.questions.every((entry) => entry.missingCodes.every((code) => codes.has(code)))).toBe(true)
  })

  it('all scoreInput values are false', () => {
    expect(registry.questions.every((entry) => entry.scoreInput === false)).toBe(true)
  })

  it('all requiredForScore values are false', () => {
    expect(registry.questions.every((entry) => entry.requiredForScore === false)).toBe(true)
  })

  it('all productionVisible values are false', () => {
    expect(registry.questions.every((entry) => entry.productionVisible === false)).toBe(true)
  })

  it('no question is APPROVED_CORE', () => {
    expect(registry.questions.some((entry) => entry.validationStatus === 'APPROVED_CORE')).toBe(false)
  })

  it('no question is a prediction feature', () => {
    expect(registry.questions.some((entry) => entry.predictionFeature)).toBe(false)
  })

  it('missing codes are unique', () => {
    expect(unique(registry.missingCodes.map((entry) => entry.code))).toBe(true)
    expect(registry.missingCodes.every((entry) => entry.countsAsValidResponse === false)).toBe(true)
  })

  it('support request remains an independent operational event', () => {
    const question = registry.questions.find((entry) => entry.questionId === 'ASDC-SUP-01')
    expect(question).toMatchObject({ operationalEvent: true, scoreCandidate: false, higherMeans: 'NOT_SCORED' })
  })

  it('global condition remains a validation anchor', () => {
    const question = registry.questions.find((entry) => entry.questionId === 'ASDC-GLB-01')
    expect(question).toMatchObject({ validationAnchor: true, scoreInput: false })
  })

  it('sleep duration remains non-monotonic', () => {
    const question = registry.questions.find((entry) => entry.questionId === 'ASDC-SLP-01')
    expect(question?.higherMeans).toBe('NON_MONOTONIC')
  })

  it('unsafe legacy fields cannot auto-migrate', () => {
    const unsafe = new Set(['mentalTension', 'sceneDemand', 'perceivedRecovery', 'energyLevel'])
    expect(registry.legacyAliases.filter((entry) => unsafe.has(entry.legacyField)).every((entry) => entry.classification !== 'RENAME_SAFE' && entry.automaticMigrationAuthorized === false)).toBe(true)
  })

  it('legacy readiness cannot map to a canonical field', () => {
    expect(registry.legacyAliases.find((entry) => entry.legacyField === 'metrics.readiness')?.canonicalCandidate).toBeNull()
  })

  it('legacy sceneRisk cannot map to a canonical field', () => {
    expect(registry.legacyAliases.find((entry) => entry.legacyField === 'metrics.sceneRisk')?.canonicalCandidate).toBeNull()
  })

  it('production has no individual measurement access', () => {
    expect(registry.accessMatrix.find((entry) => entry.role === 'PRODUCTION')).toMatchObject({ individualMeasurementAccess: false, assignedProjectIndividualData: false })
  })

  it('actors cannot access other actors measurements', () => {
    expect(registry.accessMatrix.find((entry) => entry.role === 'ACTOR')?.crossUserAccess).toBe(false)
  })

  it('registry can be serialized to JSON', () => {
    expect(JSON.parse(JSON.stringify(registry))).toEqual(registry)
  })

  it('registry export is deterministic', () => {
    expect(JSON.stringify(registry)).toBe(JSON.stringify(JSON.parse(JSON.stringify(registry))))
  })

  it('client and functions adapters do not drift', () => {
    expect(functionsRegistry).toEqual(clientRegistry)
  })

  it('traceability entries resolve to canonical questions', () => {
    expect(registry.traceability).toHaveLength(registry.questions.length)
    expect(registry.traceability.every((entry) => registry.questions.some((question) => question.questionId === entry.questionId && question.fieldName === entry.fieldName && question.constructId === entry.constructId))).toBe(true)
  })

  it('prohibited canonical outputs are absent', () => {
    expect(registry.canonicalOutputs).toEqual([])
  })
})
