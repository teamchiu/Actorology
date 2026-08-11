import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkReadAdapterOutputs } from './runtime-read-adapter-export.mjs'
import { checkReadAdapterFixtures } from './runtime-read-adapter-fixtures.mjs'
import { testReadAdapterFixtures } from './runtime-read-adapter-fixture-test.mjs'
import { loadReadAdapterSources, validateReadAdapterPackage } from './runtime-read-adapter-lib.mjs'

async function main() {
  const sources = await loadReadAdapterSources()
  const [validation, fixtureTest, outputDrift, fixtureDrift] = await Promise.all([
    validateReadAdapterPackage(sources), testReadAdapterFixtures(sources), checkReadAdapterOutputs(), checkReadAdapterFixtures(),
  ])
  const failures = [
    ...validation.failures,
    ...fixtureTest.failures,
    ...outputDrift.map((entry) => `Generated output drift: ${entry}`),
    ...fixtureDrift.map((entry) => `Fixture drift: ${entry}`),
  ]
  if (failures.length) { failures.forEach((entry) => console.error(`FAIL: ${entry}`)); process.exitCode = 1; return }
  console.log(`ARRA validation PASS (10 ASDC + 1 APEX; ${fixtureTest.validFiles.length} valid and ${fixtureTest.invalidFiles.length} invalid scenarios; runtime imports 0)`)
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
