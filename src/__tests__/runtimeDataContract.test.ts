import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import {
  deriveIdempotencyScope,
  listFixtureFiles,
  loadMasterRegistry,
  loadRuntimeContractSource,
  readFixture,
  validateRegistryCompatibility,
  validateRuntimeContractDocument,
  validateSchemaSafety,
} from '../../scripts/runtime-contract-lib.mjs'

describe('Actorlogy ACRDC-001 canonical runtime data contract', () => {
  it('uses the Product Owner identifiers, closed schemas, and false authorization flags', async () => {
    const source = await loadRuntimeContractSource()
    expect(source['x-actorology'].contractId).toBe('ACRDC-001')
    expect(source['x-actorology'].contractVersion).toBe('ACRDC-0.1-DRAFT')
    expect(validateSchemaSafety(source)).toEqual([])
  })

  it('resolves every unchanged AMR Question–Field pair and all 14 missing codes', async () => {
    const [source, registry] = await Promise.all([loadRuntimeContractSource(), loadMasterRegistry()])
    expect(registry.questions).toHaveLength(11)
    expect(registry.missingCodes).toHaveLength(14)
    expect(validateRegistryCompatibility(source, registry)).toEqual([])
  })

  it('accepts every valid synthetic fixture', async () => {
    const [source, registry, files] = await Promise.all([loadRuntimeContractSource(), loadMasterRegistry(), listFixtureFiles('valid')])
    expect(files.length).toBeGreaterThanOrEqual(8)
    for (const file of files) {
      const fixture = await readFixture(file)
      expect(fixture.metadata.expectedValid).toBe(true)
      expect(validateRuntimeContractDocument(fixture.document, source, registry).issues).toEqual([])
    }
  })

  it('pins every invalid fixture to its exact primary error code and rule', async () => {
    const [source, registry, files] = await Promise.all([loadRuntimeContractSource(), loadMasterRegistry(), listFixtureFiles('invalid')])
    expect(files.length).toBeGreaterThanOrEqual(25)
    for (const file of files) {
      const fixture = await readFixture(file)
      const result = validateRuntimeContractDocument(fixture.document, source, registry)
      expect(result.ok, file).toBe(false)
      expect(result.primaryIssue?.code, file).toBe(fixture.metadata.expectedErrorCode)
      expect(result.primaryIssue?.rule, file).toBe(fixture.metadata.expectedRule)
    }
  })

  it('derives one logical idempotency scope for equivalent retry records', async () => {
    const [first, second] = await Promise.all([
      readFixture('shared/runtime-data-contract/fixtures/valid/server-record.valid.json'),
      readFixture('shared/runtime-data-contract/fixtures/valid/idempotency-equivalent.valid.json'),
    ])
    expect(deriveIdempotencyScope(first.document)).toBe(deriveIdempotencyScope(second.document))
  })

  it('isolates idempotency scopes across actors and verified projects', async () => {
    const fixture = await readFixture('shared/runtime-data-contract/fixtures/valid/server-record.valid.json')
    const baseline = fixture.document
    const otherActor = { ...baseline, authenticatedActorId: 'synthetic_actor_002' }
    const otherProject = {
      ...baseline,
      verifiedProjectId: 'synthetic_project_002',
      clientPayload: { ...baseline.clientPayload, requestedProjectId: 'synthetic_project_002' },
    }
    expect(deriveIdempotencyScope(otherActor)).not.toBe(deriveIdempotencyScope(baseline))
    expect(deriveIdempotencyScope(otherProject)).not.toBe(deriveIdempotencyScope(baseline))
  })

  it('keeps client and Functions type-only adapters byte-identical and disconnected from runtime', async () => {
    const [client, functions] = await Promise.all([
      readFile('src/contracts/runtimeDataContract.generated.ts', 'utf8'),
      readFile('functions/src/contracts/runtimeDataContract.generated.ts', 'utf8'),
    ])
    expect(functions).toBe(client)
    expect(client).toContain("export type RuntimeContractId = \"ACRDC-001\"")
    expect(client).not.toMatch(/^import /m)
  })
})
