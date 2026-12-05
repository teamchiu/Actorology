import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import {
  artifactDirectory,
  docsDirectory,
  relativePath,
  requiredDocs,
} from './pilot-readiness-implementation-lib.mjs'

const manifestPath = relativePath('docs', 'actorlogy', 'spec-manifest.json')
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const version = 'STEP-2L-0.1.0'
const codeAndTests = [
  'src/firebase/config.ts',
  'src/api/apiClient.ts',
  'src/services/checkinSubmission.ts',
  'src/stores/useOfflineQueueStore.ts',
  'functions/src/middleware.ts',
  'functions/src/writePath/types.ts',
  'functions/src/pilotReadiness/pilotGate.ts',
  'functions/src/pilotReadiness/securityEvent.ts',
  'functions/src/pilotReadiness/retentionPolicy.ts',
  'functions/src/pilotReadiness/retentionJob.ts',
  'functions/src/pilotReadiness/__tests__/appCheckReplay.emulator.test.ts',
  'functions/src/pilotReadiness/__tests__/retention.emulator.test.ts',
  'functions/src/pilotReadiness/__tests__/securityAlerts.emulator.test.ts',
  'playwright.pilot-hosted.config.ts',
  'tests/e2e/support/pilotSyntheticFixture.ts',
  'tests/e2e/pilot-app-check-hosted.spec.ts',
]
const scripts = [
  'scripts/pilot-readiness-implementation-lib.mjs',
  'scripts/pilot-readiness-implementation-validate.mjs',
  'scripts/pilot-readiness-implementation-manifest.mjs',
]
const entries = [
  ['HUMAN-APPROVAL-025', '1.0.0', 'docs/actorlogy/HUMAN-APPROVAL-025_v1.0.0_Step-2L-Local-Pilot-Readiness-Implementation.md', 1, true],
  ...requiredDocs.map(name => [`STEP-2L-${name.replace(/\.md$/, '').replaceAll('_', '-')}`, version, `${docsDirectory}/${name}`, 9, false]),
  ['STEP-2L-LOCAL-IMPLEMENTATION-EVIDENCE', version, `${artifactDirectory}/local-implementation-evidence.json`, 9, false],
  ['STEP-2L-DEPENDENCY-EVIDENCE', version, `${artifactDirectory}/dependency-security-evidence.json`, 9, false],
  ...codeAndTests.map(path => [`STEP-2L-${path.replaceAll('/', '-').replaceAll('.', '-').toUpperCase()}`, version, path, 9, false]),
  ...scripts.map(path => [`STEP-2L-${path.replaceAll('/', '-').replaceAll('.', '-').toUpperCase()}`, version, path, 9, false]),
]

const replaceablePaths = new Set(entries.map(([, , path]) => path))
const replaceableIds = new Set(entries.map(([id]) => id))
manifest.document_registry = manifest.document_registry.filter(item => !replaceablePaths.has(item.path) && !replaceableIds.has(item.document_id))
for (const [document_id, entryVersion, path, precedence_rank, implementationAuthority] of entries) {
  const bytes = await readFile(relativePath(...path.split('/')))
  manifest.document_registry.push({
    document_id,
    version: entryVersion,
    path,
    classification: implementationAuthority ? 'AUTHORITATIVE_CONTRACT' : 'AUTHORITATIVE_PROVISIONAL',
    precedence_rank,
    implementation_authority: implementationAuthority,
    real_data_authorized: false,
    sha256: sha(bytes),
  })
}

for (const path of ['AGENTS.override.md', 'docs/actorlogy/CODEX_HANDOFF.md']) {
  const entry = manifest.document_registry.find(item => item.path === path)
  if (!entry) throw new Error(`MANIFEST_EXISTING_ENTRY_NOT_FOUND:${path}`)
  entry.sha256 = sha(await readFile(relativePath(...path.split('/'))))
}

await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')
console.log(`Step 2L manifest reconciled (${entries.length} entries; real-data authority false)`)
