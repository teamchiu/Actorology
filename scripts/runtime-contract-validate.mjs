import {
  loadMasterRegistry,
  loadRuntimeContractSource,
  validateRegistryCompatibility,
  validateSchemaSafety,
} from './runtime-contract-lib.mjs'
import { buildRuntimeContractOutputs, checkRuntimeContractOutputs } from './runtime-contract-export.mjs'
import { buildFixtureOutputs, checkFixtureOutputs } from './runtime-contract-fixtures.mjs'
import { validateFixtures } from './runtime-contract-fixture-test.mjs'

const [source, registry] = await Promise.all([loadRuntimeContractSource(), loadMasterRegistry()])
const failures = []
const safetyErrors = validateSchemaSafety(source)
const registryErrors = validateRegistryCompatibility(source, registry)
failures.push(...safetyErrors.map((entry) => `schema safety: ${entry}`))
failures.push(...registryErrors.map((entry) => `registry compatibility: ${entry}`))

const fixtures = await validateFixtures(source, registry)
failures.push(...fixtures.failures)
const firstOutputs = await buildRuntimeContractOutputs()
const secondOutputs = await buildRuntimeContractOutputs()
if (![...firstOutputs.entries()].every(([target, contents]) => secondOutputs.get(target) === contents)) failures.push('Generated ACRDC outputs are not deterministic.')
const outputDrift = await checkRuntimeContractOutputs(firstOutputs)
if (outputDrift.length) failures.push(`Generated adapter/artifact/document drift: ${outputDrift.join(', ')}`)
const fixtureDrift = await checkFixtureOutputs(buildFixtureOutputs())
if (fixtureDrift.length) failures.push(`Synthetic fixture drift: ${fixtureDrift.join(', ')}`)

if (failures.length) {
  failures.forEach((failure) => console.error(`FAIL: ${failure}`))
  console.error(`ACRDC validation failed (${failures.length} failure(s)).`)
  process.exitCode = 1
} else {
  console.log(`PASS: ACRDC schema safety (${safetyErrors.length} errors)`)
  console.log(`PASS: AMR compatibility (${registry.questions.length} Question–Field pairs)`)
  console.log(`PASS: Synthetic fixtures (${fixtures.validFiles.length} valid, ${fixtures.invalidFiles.length} invalid with exact error rules)`)
  console.log(`PASS: Generated drift (${firstOutputs.size} outputs and ${buildFixtureOutputs().size} fixtures)`)
  console.log('STEP 2A ACRDC validation PASS')
}
