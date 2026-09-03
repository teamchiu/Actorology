import { readFile, writeFile } from 'node:fs/promises'
import { approvalPath, artifactPath, docsDirectory, expectedDocs, relativePath, runtimePath, scriptPaths, sha256Bytes, testPaths } from './firebase-pilot-gate-c0-implementation-lib.mjs'

const manifestPath = relativePath('docs', 'actorlogy', 'spec-manifest.json')
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
const entries = [
  ['HUMAN-APPROVAL-040', '1.0.0', approvalPath, 1, 'AUTHORITATIVE_PRODUCT_DIRECTION', false],
  ['GATE-C0-IMPLEMENTATION-ARTIFACT', 'GATE-C0-IMPL-0.1.0', artifactPath, 9, 'AUTHORITATIVE_PROVISIONAL', false],
  ['GATE-C0-IMPLEMENTATION-SRC-FIREBASE-CONFIG-TS', 'GATE-C0-IMPL-0.1.0', runtimePath, 9, 'AUTHORITATIVE_PROVISIONAL', true],
  ['GATE-C0-IMPLEMENTATION-TEST-PROVIDER', 'GATE-C0-IMPL-0.1.0', testPaths[0], 9, 'AUTHORITATIVE_PROVISIONAL', true],
  ['GATE-C0-IMPLEMENTATION-TEST-API-CLIENT', 'GATE-C0-IMPL-0.1.0', testPaths[1], 9, 'AUTHORITATIVE_PROVISIONAL', true],
  ...expectedDocs.map(name => [`GATE-C0-IMPLEMENTATION-${name.replace(/\.md$/, '').replaceAll('_', '-')}`, 'GATE-C0-IMPL-0.1.0', `${docsDirectory}/${name}`, 9, 'AUTHORITATIVE_PROVISIONAL', false]),
  ...scriptPaths.map(itemPath => [`GATE-C0-IMPLEMENTATION-${itemPath.split('/').at(-1).replace(/\.mjs$/, '').replaceAll('_', '-').toUpperCase()}`, 'GATE-C0-IMPL-0.1.0', itemPath, 9, 'AUTHORITATIVE_PROVISIONAL', false]),
]
const paths = new Set(entries.map(([, , itemPath]) => itemPath))
const ids = new Set(entries.map(([id]) => id))
manifest.document_registry = manifest.document_registry.filter(item => !paths.has(item.path) && !ids.has(item.document_id))
for (const [document_id, version, itemPath, precedence_rank, classification, implementation_authority] of entries) {
  const bytes = await readFile(relativePath(...itemPath.split('/')))
  manifest.document_registry.push({
    document_id,
    version,
    path: itemPath,
    classification,
    precedence_rank,
    implementation_authority,
    real_data_authorized: false,
    sha256: sha256Bytes(bytes),
  })
}
for (const itemPath of ['AGENTS.override.md', 'docs/actorlogy/CODEX_HANDOFF.md']) {
  const entry = manifest.document_registry.find(item => item.path === itemPath)
  if (!entry) throw new Error(`MANIFEST_EXISTING_ENTRY_NOT_FOUND:${itemPath}`)
  entry.sha256 = sha256Bytes(await readFile(relativePath(...itemPath.split('/'))))
}
await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')
console.log(`Gate C0 implementation manifest reconciled (${entries.length} Gate entries; Runtime/test implementation authority only)`)
