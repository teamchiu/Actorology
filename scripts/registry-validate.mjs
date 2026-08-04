import { buildRegistryOutputs, checkRegistryOutputs, loadRegistrySource } from './registry-export.mjs'
import { validateRegistry, validationFailures } from './registry-lib.mjs'

const registry = await loadRegistrySource()
const firstBuild = await buildRegistryOutputs()
const secondBuild = await buildRegistryOutputs()
const deterministic = [...firstBuild.entries()].every(([target, contents]) => secondBuild.get(target) === contents)
const drift = await checkRegistryOutputs(firstBuild)
const results = validateRegistry(registry, {
  adapterDriftFree: drift.length === 0,
  artifactDeterministic: deterministic,
})

for (const entry of results) {
  console.log(`${entry.ok ? 'PASS' : 'FAIL'}: ${entry.rule}${entry.ok ? '' : ` — ${entry.detail}`}`)
}

const failures = validationFailures(results)
if (failures.length) {
  console.error(`Registry validation failed: ${failures.length} rule(s).`)
  process.exitCode = 1
} else {
  console.log(`Registry validation PASS (${results.length} rules)`)
}
