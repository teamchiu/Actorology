import { readFile, writeFile } from 'node:fs/promises'
import { approvalPaths, artifactPath, docsDirectory, expectedDocs, relativePath, scriptPaths, sha256Bytes } from './firebase-pilot-gate-b-audit-lib.mjs'

const manifestPath = relativePath('docs', 'actorlogy', 'spec-manifest.json')
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
const entries = [
  ...approvalPaths.map((itemPath, index) => [`HUMAN-APPROVAL-0${31 + index}`, '1.0.0', itemPath, 1, 'AUTHORITATIVE_PRODUCT_DIRECTION']),
  ['GATE-B-ACCEPTANCE-ARTIFACT', 'GATE-B-ACCEPTANCE-0.1-DRAFT', artifactPath, 9, 'AUTHORITATIVE_PROVISIONAL'],
  ...expectedDocs.map(name => [`GATE-B-ACCEPTANCE-${name.replace(/\.md$/, '').replaceAll('_', '-')}`, 'GATE-B-ACCEPTANCE-0.1-DRAFT', `${docsDirectory}/${name}`, 9, 'AUTHORITATIVE_PROVISIONAL']),
  ...scriptPaths.map(itemPath => [`GATE-B-ACCEPTANCE-${itemPath.split('/').at(-1).replace(/\.mjs$/, '').replaceAll('_', '-').toUpperCase()}`, 'GATE-B-ACCEPTANCE-0.1-DRAFT', itemPath, 9, 'AUTHORITATIVE_PROVISIONAL']),
]

const paths = new Set(entries.map(([, , itemPath]) => itemPath))
const ids = new Set(entries.map(([id]) => id))
manifest.document_registry = manifest.document_registry.filter(item => !paths.has(item.path) && !ids.has(item.document_id))
for (const [document_id, version, itemPath, precedence_rank, classification] of entries) {
  const bytes = await readFile(relativePath(...itemPath.split('/')))
  manifest.document_registry.push({
    document_id,
    version,
    path: itemPath,
    classification,
    precedence_rank,
    implementation_authority: false,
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
console.log(`Gate B acceptance manifest reconciled (${entries.length} entries; implementation/data authority false)`)
