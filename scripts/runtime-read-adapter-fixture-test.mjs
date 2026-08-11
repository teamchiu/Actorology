import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { executeReadFixture, listReadFixtureFiles, loadReadAdapterSources, readReadFixture, relativePath } from './runtime-read-adapter-lib.mjs'

function validateAssertions(fixture, result, file) {
  const failures = []
  const a = fixture.metadata.assertions ?? {}
  const value = result.value
  if (a.questionCount !== undefined && value.questions.length !== a.questionCount) failures.push(`${file} questionCount mismatch.`)
  if (a.completionState && value.completion.state !== a.completionState) failures.push(`${file} completion state mismatch.`)
  if (a.locale && value.locale !== a.locale) failures.push(`${file} locale mismatch.`)
  if (a.status && value.status !== a.status) failures.push(`${file} status mismatch.`)
  if (a.requiredCount !== undefined && value.completion.requiredCount !== a.requiredCount) failures.push(`${file} required count mismatch.`)
  if (a.supportValue) {
    const support = value.questions.find((entry) => entry.questionId === 'ASDC-SUP-01')
    if (support?.localResponse?.value !== a.supportValue || JSON.stringify(support.control.allowedValues) !== JSON.stringify(['YES', 'NO', 'UNSURE'])) failures.push(`${file} support assertion failed.`)
  }
  if (a.bodyBlocked) {
    const body = value.questions.find((entry) => entry.questionId === 'ASDC-PHY-02')
    if (body?.blockedReason !== 'BODY_REGION_DICTIONARY_UNAVAILABLE' || body?.control.enabled !== false) failures.push(`${file} body blocked assertion failed.`)
  }
  if (a.systemMissingAbsent && value.questions.some((q) => q.missingOptions.some((m) => ['AL_ALERT_NOT_SEEN', 'TE_TECHNICAL_ERROR', 'EW_EXPIRED_WINDOW', 'PD_PRODUCTION_DAY_CHANGED', 'UK_UNKNOWN'].includes(m.missingCode)))) failures.push(`${file} exposes a system missing code.`)
  return failures
}

export async function testReadAdapterFixtures(sources) {
  sources ??= await loadReadAdapterSources()
  const failures = []
  const validFiles = await listReadFixtureFiles('valid')
  const invalidFiles = await listReadFixtureFiles('invalid')
  if (validFiles.length < 15) failures.push(`Valid fixture minimum not met: ${validFiles.length} < 15.`)
  if (invalidFiles.length < 20) failures.push(`Invalid fixture minimum not met: ${invalidFiles.length} < 20.`)
  for (const file of validFiles) {
    const fixture = await readReadFixture(file)
    const rel = relativePath(file)
    const result = executeReadFixture(fixture, sources)
    if (!result.ok) { failures.push(`${rel} should pass: ${result.error?.errorCode}/${result.error?.rule}`); continue }
    failures.push(...validateAssertions(fixture, result, rel))
    const repeats = fixture.metadata.assertions?.deterministicRepeats ?? 1
    for (let index = 1; index < repeats; index += 1) if (JSON.stringify(executeReadFixture(fixture, sources)) !== JSON.stringify(result)) failures.push(`${rel} deterministic repeat mismatch.`)
  }
  for (const file of invalidFiles) {
    const fixture = await readReadFixture(file)
    const rel = relativePath(file)
    const result = executeReadFixture(fixture, sources)
    if (result.ok) failures.push(`${rel} should be rejected.`)
    else if (result.error?.errorCode !== fixture.metadata.expectedErrorCode || result.error?.rule !== fixture.metadata.expectedRule) failures.push(`${rel} expected ${fixture.metadata.expectedErrorCode}/${fixture.metadata.expectedRule}, received ${result.error?.errorCode}/${result.error?.rule}.`)
  }
  return { failures, validFiles, invalidFiles }
}

async function main() {
  const result = await testReadAdapterFixtures()
  if (result.failures.length) { result.failures.forEach((entry) => console.error(`FAIL: ${entry}`)); process.exitCode = 1; return }
  console.log(`ARRA fixture tests PASS (${result.validFiles.length} valid, ${result.invalidFiles.length} invalid; exact primary rules verified)`)
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
