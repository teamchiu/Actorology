import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  deriveIdempotencyScope,
  listFixtureFiles,
  loadMasterRegistry,
  loadRuntimeContractSource,
  readFixture,
  relativeToRoot,
  validateRuntimeContractDocument,
} from './runtime-contract-lib.mjs'

export async function validateFixtures(source, registry) {
  const failures = []
  const validFiles = await listFixtureFiles('valid')
  const invalidFiles = await listFixtureFiles('invalid')
  if (validFiles.length < 8) failures.push(`Valid fixture minimum not met: ${validFiles.length} < 8.`)
  if (invalidFiles.length < 25) failures.push(`Invalid fixture minimum not met: ${invalidFiles.length} < 25.`)
  const idempotencyGroups = new Map()

  for (const filePath of validFiles) {
    const fixture = await readFixture(filePath)
    if (fixture.metadata?.expectedValid !== true || typeof fixture.metadata?.description !== 'string') {
      failures.push(`${relativeToRoot(filePath)} lacks valid fixture metadata.`)
      continue
    }
    const result = validateRuntimeContractDocument(fixture.document, source, registry)
    if (!result.ok) failures.push(`${relativeToRoot(filePath)} should pass: ${result.errors.join(' | ')}`)
    if (fixture.metadata.idempotencyGroup) {
      const scope = deriveIdempotencyScope(fixture.document)
      if (!scope) failures.push(`${relativeToRoot(filePath)} idempotency group requires SERVER_RECORD.`)
      else {
        const entries = idempotencyGroups.get(fixture.metadata.idempotencyGroup) ?? []
        entries.push(scope)
        idempotencyGroups.set(fixture.metadata.idempotencyGroup, entries)
      }
    }
  }

  for (const [group, scopes] of idempotencyGroups) {
    if (scopes.length < 2 || new Set(scopes).size !== 1) failures.push(`Idempotency group ${group} must contain equivalent scopes.`)
  }

  for (const filePath of invalidFiles) {
    const fixture = await readFixture(filePath)
    const metadata = fixture.metadata
    if (metadata?.expectedValid !== false || typeof metadata?.expectedErrorCode !== 'string' || typeof metadata?.expectedRule !== 'string' || typeof metadata?.description !== 'string') {
      failures.push(`${relativeToRoot(filePath)} lacks invalid fixture metadata.`)
      continue
    }
    const result = validateRuntimeContractDocument(fixture.document, source, registry)
    if (result.ok) {
      failures.push(`${relativeToRoot(filePath)} should be rejected.`)
      continue
    }
    if (result.primaryIssue?.code !== metadata.expectedErrorCode || result.primaryIssue?.rule !== metadata.expectedRule) {
      failures.push(`${relativeToRoot(filePath)} expected primary ${metadata.expectedErrorCode}/${metadata.expectedRule}, received ${result.primaryIssue?.code}/${result.primaryIssue?.rule}.`)
    }
  }
  return { failures, validFiles, invalidFiles, idempotencyGroups }
}

async function main() {
  const [source, registry] = await Promise.all([loadRuntimeContractSource(), loadMasterRegistry()])
  const result = await validateFixtures(source, registry)
  if (result.failures.length) {
    result.failures.forEach((failure) => console.error(`FAIL: ${failure}`))
    process.exitCode = 1
    return
  }
  console.log(`ACRDC fixture tests PASS (${result.validFiles.length} valid, ${result.invalidFiles.length} invalid, exact primary error rules verified)`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
