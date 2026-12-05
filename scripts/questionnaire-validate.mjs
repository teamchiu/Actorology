import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkQuestionnaireOutputs } from './questionnaire-export.mjs'
import { checkQuestionnaireFixtures } from './questionnaire-fixtures.mjs'
import { validateQuestionnaireFixtures } from './questionnaire-fixture-test.mjs'
import { loadQuestionnaireRegistry, loadQuestionnaireRuntimeContract, loadQuestionnaireSource, validateQuestionnaireDefinition } from './questionnaire-lib.mjs'

async function main() {
  const [source, registry, runtimeContract] = await Promise.all([loadQuestionnaireSource(), loadQuestionnaireRegistry(), loadQuestionnaireRuntimeContract()])
  const result = validateQuestionnaireDefinition(source, registry, runtimeContract)
  const fixtureResult = await validateQuestionnaireFixtures(source, registry, runtimeContract)
  const outputDrift = await checkQuestionnaireOutputs()
  const fixtureDrift = await checkQuestionnaireFixtures()
  const failures = [...result.errors, ...fixtureResult.failures, ...outputDrift.map((entry) => `Generated output drift: ${entry}`), ...fixtureDrift.map((entry) => `Fixture drift: ${entry}`)]
  if (failures.length) { failures.forEach((entry) => console.error(`FAIL: ${entry}`)); process.exitCode = 1; return }
  console.log(`AQD validation PASS (${source.morningQuestionnaire.questions.length} ASDC + ${source.exposureQuestionnaire.questions.length} APEX; ${fixtureResult.validFiles.length} valid and ${fixtureResult.invalidFiles.length} invalid scenarios)`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
