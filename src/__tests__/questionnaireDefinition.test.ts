import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import {
  listQuestionnaireFixtureFiles, loadQuestionnaireRegistry, loadQuestionnaireRuntimeContract,
  loadQuestionnaireSource, readQuestionnaireFixture, validateQuestionnaireDefinition, validateSyntheticScenario,
} from '../../scripts/questionnaire-lib.mjs'

describe('Actorlogy AQD-001 questionnaire definition', () => {
  it('keeps all runtime and production authorization flags false', async () => {
    const source = await loadQuestionnaireSource()
    expect(source.metadata).toMatchObject({
      definitionId: 'AQD-001', definitionVersion: 'AQD-0.1-DRAFT', runtimeRenderAuthorized: false,
      runtimeReadAuthorized: false, runtimeWriteAuthorized: false, firestoreIntegrationAuthorized: false,
      productionDeploymentAuthorized: false, compositeAuthorized: false, predictionAuthorized: false,
      productionIndividualAccessAuthorized: false, realUserDataAuthorized: false,
    })
  })

  it('tracks the actual AMR split of ten ASDC questions and one APEX question', async () => {
    const source = await loadQuestionnaireSource()
    expect(source.morningQuestionnaire.questions).toHaveLength(10)
    expect(source.exposureQuestionnaire.questions).toHaveLength(1)
    expect(source.authorityCountReconciliation).toMatchObject({
      approvalRequestedAsdcQuestionCount: 11, registryAsdcQuestionCount: 10, registryApexQuestionCount: 1,
      disposition: 'TRACK_REGISTRY_10_ASDC_PLUS_1_APEX_WITHOUT_RECLASSIFICATION',
    })
  })

  it('resolves every Question/Field pair against AMR and ACRDC', async () => {
    const [source, registry, runtimeContract] = await Promise.all([loadQuestionnaireSource(), loadQuestionnaireRegistry(), loadQuestionnaireRuntimeContract()])
    expect(validateQuestionnaireDefinition(source, registry, runtimeContract).issues).toEqual([])
  })

  it('keeps body-region answered input blocked and support independent', async () => {
    const source = await loadQuestionnaireSource()
    expect(source.bodyRegionGuard).toMatchObject({ approvedRegionCodes: [], runtimeControlEnabled: false, answeredResponseAuthorized: false })
    expect(source.supportPresentation).toMatchObject({ allowedValues: ['YES', 'NO', 'UNSURE'], visibilityRule: 'ALWAYS', independentFromScoresAndThresholds: true, runtimeEventCreationAuthorized: false })
  })

  it('accepts at least ten valid synthetic presentation scenarios', async () => {
    const [source, registry, runtimeContract, files] = await Promise.all([loadQuestionnaireSource(), loadQuestionnaireRegistry(), loadQuestionnaireRuntimeContract(), listQuestionnaireFixtureFiles('valid')])
    expect(files.length).toBeGreaterThanOrEqual(10)
    for (const file of files) expect(validateSyntheticScenario(await readQuestionnaireFixture(file), source, registry, runtimeContract).issues, file).toEqual([])
  })

  it('pins at least twenty invalid scenarios to exact primary rules', async () => {
    const [source, registry, runtimeContract, files] = await Promise.all([loadQuestionnaireSource(), loadQuestionnaireRegistry(), loadQuestionnaireRuntimeContract(), listQuestionnaireFixtureFiles('invalid')])
    expect(files.length).toBeGreaterThanOrEqual(20)
    for (const file of files) {
      const fixture = await readQuestionnaireFixture(file)
      const result = validateSyntheticScenario(fixture, source, registry, runtimeContract)
      expect(result.ok, file).toBe(false)
      expect(result.primaryIssue?.code, file).toBe(fixture.metadata.expectedErrorCode)
      expect(result.primaryIssue?.rule, file).toBe(fixture.metadata.expectedRule)
    }
  })

  it('keeps generated client and Functions adapters byte-identical and type-only', async () => {
    const [client, functions] = await Promise.all([
      readFile('src/questionnaires/generated/questionnaireDefinition.generated.ts', 'utf8'),
      readFile('functions/src/questionnaires/generated/questionnaireDefinition.generated.ts', 'utf8'),
    ])
    expect(functions).toBe(client)
    expect(client).toContain('export type QuestionnaireDefinitionId = "AQD-001"')
    expect(client).not.toMatch(/^import /m)
    expect(client).not.toContain('questionnaireDefinition =')
  })
})
