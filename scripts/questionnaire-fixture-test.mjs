import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  listQuestionnaireFixtureFiles, loadQuestionnaireRegistry, loadQuestionnaireRuntimeContract,
  loadQuestionnaireSource, questionnaireRelativePath, readQuestionnaireFixture, validateSyntheticScenario,
} from './questionnaire-lib.mjs'

export async function validateQuestionnaireFixtures(source, registry, runtimeContract) {
  const failures = []
  const validFiles = await listQuestionnaireFixtureFiles('valid')
  const invalidFiles = await listQuestionnaireFixtureFiles('invalid')
  if (validFiles.length < 10) failures.push(`Valid fixture minimum not met: ${validFiles.length} < 10.`)
  if (invalidFiles.length < 20) failures.push(`Invalid fixture minimum not met: ${invalidFiles.length} < 20.`)
  for (const file of validFiles) {
    const fixture = await readQuestionnaireFixture(file)
    if (fixture.metadata?.expectedValid !== true || typeof fixture.metadata?.description !== 'string') { failures.push(`${questionnaireRelativePath(file)} lacks valid metadata.`); continue }
    const result = validateSyntheticScenario(fixture, source, registry, runtimeContract)
    if (!result.ok) failures.push(`${questionnaireRelativePath(file)} should pass: ${result.errors.join(' | ')}`)
  }
  for (const file of invalidFiles) {
    const fixture = await readQuestionnaireFixture(file)
    if (fixture.metadata?.expectedValid !== false || typeof fixture.metadata?.expectedErrorCode !== 'string' || typeof fixture.metadata?.expectedRule !== 'string') { failures.push(`${questionnaireRelativePath(file)} lacks invalid metadata.`); continue }
    const result = validateSyntheticScenario(fixture, source, registry, runtimeContract)
    if (result.ok) failures.push(`${questionnaireRelativePath(file)} should be rejected.`)
    else if (result.primaryIssue?.code !== fixture.metadata.expectedErrorCode || result.primaryIssue?.rule !== fixture.metadata.expectedRule) failures.push(`${questionnaireRelativePath(file)} expected ${fixture.metadata.expectedErrorCode}/${fixture.metadata.expectedRule}, received ${result.primaryIssue?.code}/${result.primaryIssue?.rule}.`)
  }
  return { failures, validFiles, invalidFiles }
}

async function main() {
  const [source, registry, runtimeContract] = await Promise.all([loadQuestionnaireSource(), loadQuestionnaireRegistry(), loadQuestionnaireRuntimeContract()])
  const result = await validateQuestionnaireFixtures(source, registry, runtimeContract)
  if (result.failures.length) { result.failures.forEach((entry) => console.error(`FAIL: ${entry}`)); process.exitCode = 1; return }
  console.log(`AQD fixture tests PASS (${result.validFiles.length} valid, ${result.invalidFiles.length} invalid; exact primary error rules verified)`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
