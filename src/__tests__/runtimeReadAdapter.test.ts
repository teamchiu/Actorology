import { describe, expect, it } from 'vitest'
import { createQuestionnaireViewModel } from '../../shared/runtime-read-adapter/questionnaire-read-adapter.mjs'
import { executeReadFixture, listReadFixtureFiles, loadReadAdapterSources, readReadFixture } from '../../scripts/runtime-read-adapter-lib.mjs'

const forbiddenOutputKeys = new Set([
  'actorId', 'email', 'score', 'readiness', 'recovery', 'risk', 'prediction', 'ranking',
  'shootingClearance', 'staffProcessingState', 'serverState',
])

function collectKeys(value: unknown, output = new Set<string>()) {
  if (!value || typeof value !== 'object') return output
  if (Array.isArray(value)) {
    value.forEach((entry) => collectKeys(entry, output))
    return output
  }
  Object.entries(value).forEach(([key, entry]) => {
    output.add(key)
    collectKeys(entry, output)
  })
  return output
}

describe('Actorlogy read-only questionnaire adapter', () => {
  it('pins frozen sources and keeps every authorization flag false', async () => {
    const { contract } = await loadReadAdapterSources()
    expect(contract.metadata).toMatchObject({
      adapterId: 'ARRA-001',
      adapterVersion: 'ARRA-0.1-DRAFT',
      registryId: 'AMR-001',
      registryVersion: 'AMR-1.0-DRAFT',
      runtimeContractId: 'ACRDC-001',
      runtimeContractVersion: 'ACRDC-0.1-DRAFT',
      questionnaireDefinitionId: 'AQD-001',
      questionnaireDefinitionVersion: 'AQD-0.1-DRAFT',
      runtimeImportAuthorized: false,
      runtimeRenderAuthorized: false,
      firebaseReadAuthorized: false,
      firebaseWriteAuthorized: false,
      submissionAuthorized: false,
      productionDeploymentAuthorized: false,
      realUserDataAuthorized: false,
      compositeAuthorized: false,
      riskAuthorized: false,
      predictionAuthorized: false,
    })
  })

  it('keeps Morning at 10 ASDC questions and Exposure at one separate APEX question', async () => {
    const sources = await loadReadAdapterSources()
    const morning = createQuestionnaireViewModel({ questionnaireVersion: 'ASDC-Q-0.1', locale: 'ko' }, sources)
    const exposure = createQuestionnaireViewModel({ questionnaireVersion: 'APEX-Q-0.1', locale: 'ko' }, sources)
    expect(morning.ok && morning.value.questions.map((question: { questionId: string }) => question.questionId)).toHaveLength(10)
    expect(morning.ok && morning.value.questions.every((question: { questionId: string }) => question.questionId.startsWith('ASDC-'))).toBe(true)
    expect(exposure.ok && exposure.value.questions.map((question: { questionId: string }) => question.questionId)).toEqual(['APEX-LOAD-01'])
  })

  it('resolves exact Korean and English copy without fallback', async () => {
    const sources = await loadReadAdapterSources()
    const ko = createQuestionnaireViewModel({ questionnaireVersion: 'ASDC-Q-0.1', locale: 'ko' }, sources)
    const en = createQuestionnaireViewModel({ questionnaireVersion: 'ASDC-Q-0.1', locale: 'en' }, sources)
    expect(ko.ok && en.ok).toBe(true)
    expect(ko.value.questions[0].wording).not.toBe(en.value.questions[0].wording)
    const unsupported = createQuestionnaireViewModel({ questionnaireVersion: 'ASDC-Q-0.1', locale: 'ko-KR' }, sources)
    expect(unsupported).toMatchObject({ ok: false, error: { errorCode: 'UNSUPPORTED_LOCALE', rule: 'EXPLICIT_KO_EN_ONLY' } })
  })

  it('blocks body-region answered input while support remains independent', async () => {
    const sources = await loadReadAdapterSources()
    const result = createQuestionnaireViewModel({ questionnaireVersion: 'ASDC-Q-0.1', locale: 'en' }, sources)
    expect(result.ok).toBe(true)
    const body = result.value.questions.find((question: { questionId: string }) => question.questionId === 'ASDC-PHY-02')
    const support = result.value.questions.find((question: { questionId: string }) => question.questionId === 'ASDC-SUP-01')
    expect(body).toMatchObject({ blockedReason: 'BODY_REGION_DICTIONARY_UNAVAILABLE', control: { enabled: false } })
    expect(support).toMatchObject({ visibility: { ruleId: 'ALWAYS', alwaysAccessible: true }, control: { allowedValues: ['YES', 'NO', 'UNSURE'] } })
  })

  it('exposes actor-selectable missing options only and treats required-count zero locally', async () => {
    const sources = await loadReadAdapterSources()
    const result = createQuestionnaireViewModel({
      questionnaireVersion: 'ASDC-Q-0.1',
      locale: 'en',
      localResponses: [{ questionId: 'ASDC-SLP-01', fieldName: 'sleep_duration_min', responseState: 'MISSING', missingCode: 'RC_CANNOT_RECALL' }],
    }, sources)
    expect(result.ok).toBe(true)
    expect(result.value.completion).toMatchObject({ state: 'READY_FOR_SUBMISSION', requiredCount: 0, scoreOrReadinessMeaning: false })
    expect(result.value.questions.flatMap((question: { missingOptions: { missingCode: string }[] }) => question.missingOptions).map((option: { missingCode: string }) => option.missingCode)).not.toContain('AL_ALERT_NOT_SEEN')
  })

  it('is deterministic and emits no prohibited identity, score, risk, prediction, or server fields', async () => {
    const sources = await loadReadAdapterSources()
    const input = { questionnaireVersion: 'APEX-Q-0.1', locale: 'en' }
    const first = createQuestionnaireViewModel(input, sources)
    const second = createQuestionnaireViewModel(structuredClone(input), structuredClone(sources))
    expect(second).toEqual(first)
    expect(first.ok).toBe(true)
    const keys = collectKeys(first)
    expect([...forbiddenOutputKeys].filter((key) => keys.has(key))).toEqual([])
    expect(first.value).toMatchObject({ runtimeRenderable: false, completion: { scoreOrReadinessMeaning: false } })
  })

  it('verifies every synthetic fixture primary error code and rule exactly', async () => {
    const sources = await loadReadAdapterSources()
    const validFiles = await listReadFixtureFiles('valid')
    const invalidFiles = await listReadFixtureFiles('invalid')
    expect(validFiles).toHaveLength(15)
    expect(invalidFiles.length).toBeGreaterThanOrEqual(20)
    for (const file of validFiles) expect(executeReadFixture(await readReadFixture(file), sources).ok, file).toBe(true)
    for (const file of invalidFiles) {
      const fixture = await readReadFixture(file)
      const result = executeReadFixture(fixture, sources)
      expect(result.ok, file).toBe(false)
      expect(result.error, file).toMatchObject({ errorCode: fixture.metadata.expectedErrorCode, rule: fixture.metadata.expectedRule })
    }
  })
})
