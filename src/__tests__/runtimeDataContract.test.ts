import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import {
  listFixtureFiles,
  loadMasterRegistry,
  loadRuntimeContractSource,
  readFixture,
  validateRegistryCompatibility,
  validateRuntimeContractDocument,
  validateSchemaSafety,
} from '../../scripts/runtime-contract-lib.mjs'

describe('Actorlogy Step 2A canonical runtime data contract', () => {
  it('keeps every object schema closed and every activation flag false', async () => {
    const source = await loadRuntimeContractSource()
    expect(validateSchemaSafety(source)).toEqual([])
  })

  it('resolves all AMR Question–Field pairs without changing the registry', async () => {
    const [source, registry] = await Promise.all([
      loadRuntimeContractSource(),
      loadMasterRegistry(),
    ])
    expect(registry.questions).toHaveLength(11)
    expect(validateRegistryCompatibility(source, registry)).toEqual([])
  })

  it('accepts every valid synthetic fixture', async () => {
    const [source, registry, files] = await Promise.all([
      loadRuntimeContractSource(),
      loadMasterRegistry(),
      listFixtureFiles('valid'),
    ])
    const results = await Promise.all(files.map(async (file) =>
      validateRuntimeContractDocument(await readFixture(file), source, registry)))
    expect(results.every((result) => result.ok)).toBe(true)
  })

  it('rejects every invalid synthetic fixture', async () => {
    const [source, registry, files] = await Promise.all([
      loadRuntimeContractSource(),
      loadMasterRegistry(),
      listFixtureFiles('invalid'),
    ])
    const results = await Promise.all(files.map(async (file) =>
      validateRuntimeContractDocument(await readFixture(file), source, registry)))
    expect(results.every((result) => !result.ok)).toBe(true)
  })

  it('keeps Client and Functions generated type adapters byte-identical', async () => {
    const [client, functions] = await Promise.all([
      readFile('src/contracts/runtimeDataContract.generated.ts', 'utf8'),
      readFile('functions/src/contracts/runtimeDataContract.generated.ts', 'utf8'),
    ])
    expect(functions).toBe(client)
  })
})
