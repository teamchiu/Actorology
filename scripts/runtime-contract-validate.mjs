import {
  listFixtureFiles,
  loadMasterRegistry,
  loadRuntimeContractSource,
  readFixture,
  relativeToRoot,
  validateRegistryCompatibility,
  validateRuntimeContractDocument,
  validateSchemaSafety,
} from './runtime-contract-lib.mjs'
import { buildRuntimeContractOutputs, checkRuntimeContractOutputs } from './runtime-contract-export.mjs'

const [source, registry] = await Promise.all([
  loadRuntimeContractSource(),
  loadMasterRegistry(),
])

const failures = []
const safetyErrors = validateSchemaSafety(source)
const registryErrors = validateRegistryCompatibility(source, registry)
if (safetyErrors.length) failures.push(...safetyErrors.map((entry) => `schema safety: ${entry}`))
if (registryErrors.length) failures.push(...registryErrors.map((entry) => `registry compatibility: ${entry}`))

const validFiles = await listFixtureFiles('valid')
const invalidFiles = await listFixtureFiles('invalid')
for (const filePath of validFiles) {
  const result = validateRuntimeContractDocument(await readFixture(filePath), source, registry)
  if (!result.ok) failures.push(`${relativeToRoot(filePath)} should pass: ${result.errors.join(' | ')}`)
}
for (const filePath of invalidFiles) {
  const result = validateRuntimeContractDocument(await readFixture(filePath), source, registry)
  if (result.ok) failures.push(`${relativeToRoot(filePath)} should be rejected.`)
}

const firstOutputs = await buildRuntimeContractOutputs()
const secondOutputs = await buildRuntimeContractOutputs()
const deterministic = [...firstOutputs.entries()].every(([target, contents]) => secondOutputs.get(target) === contents)
if (!deterministic) failures.push('Generated runtime contract outputs are not deterministic.')
const drift = await checkRuntimeContractOutputs(firstOutputs)
if (drift.length) failures.push(`Generated adapter/artifact drift: ${drift.join(', ')}`)

if (failures.length) {
  failures.forEach((failure) => console.error(`FAIL: ${failure}`))
  console.error(`Step 2A runtime contract validation failed (${failures.length} failure(s)).`)
  process.exitCode = 1
} else {
  console.log(`PASS: Schema safety (${safetyErrors.length} errors)`)
  console.log(`PASS: AMR registry compatibility (${registry.questions.length} Question–Field pairs)`)
  console.log(`PASS: Valid synthetic fixtures (${validFiles.length})`)
  console.log(`PASS: Invalid synthetic fixtures rejected (${invalidFiles.length})`)
  console.log(`PASS: Client/Functions adapter drift (${firstOutputs.size} generated outputs)`)
  console.log('STEP 2A runtime contract validation PASS')
}
