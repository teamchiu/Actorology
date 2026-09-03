import { readFile, writeFile } from 'node:fs/promises'
import { approvalPath, artifactPath, docsDirectory, expectedDocs, relativePath, scriptPaths, sha256Bytes } from './firebase-pilot-gate-c0-review-lib.mjs'

const manifestPath = relativePath('docs', 'actorlogy', 'spec-manifest.json')
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
const entries = [
  ['HUMAN-APPROVAL-039', '1.0.0', approvalPath, 1, 'AUTHORITATIVE_PRODUCT_DIRECTION'],
  ['GATE-C0-ENTERPRISE-PROVIDER-REVIEW-ARTIFACT', 'GATE-C0-0.1-DRAFT', artifactPath, 9, 'AUTHORITATIVE_PROVISIONAL'],
  ...expectedDocs.map(name => [`GATE-C0-${name.replace(/\.md$/, '').replaceAll('_', '-')}`, 'GATE-C0-0.1-DRAFT', `${docsDirectory}/${name}`, 9, 'AUTHORITATIVE_PROVISIONAL']),
  ...scriptPaths.map(itemPath => [`GATE-C0-${itemPath.split('/').at(-1).replace(/\.mjs$/, '').replaceAll('_', '-').toUpperCase()}`, 'GATE-C0-0.1-DRAFT', itemPath, 9, 'AUTHORITATIVE_PROVISIONAL']),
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
await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')
console.log(`Gate C0 manifest reconciled (${entries.length} entries; implementation/data authority false)`)
