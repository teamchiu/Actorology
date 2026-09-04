import { readFile, writeFile } from 'node:fs/promises'
import {
  approvalPath, artifactPath, docsDirectory, expectedDocs, relativePath,
  scriptPaths, sha256Bytes, version,
} from './firebase-pilot-gate-c0-audit-lib.mjs'

const manifestPath = relativePath('docs', 'actorlogy', 'spec-manifest.json')
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
const entries = [
  ['HUMAN-APPROVAL-041', '1.0.0', approvalPath, 1, 'AUTHORITATIVE_PRODUCT_DIRECTION'],
  ['GATE-C0-AUDIT-ARTIFACT', version, artifactPath, 9, 'AUTHORITATIVE_PROVISIONAL'],
  ...expectedDocs.map(name => [
    `GATE-C0-AUDIT-${name.replace(/\.md$/, '').replaceAll('_', '-')}`,
    version,
    `${docsDirectory}/${name}`,
    9,
    'AUTHORITATIVE_PROVISIONAL',
  ]),
  ...scriptPaths.map(itemPath => [
    `GATE-C0-AUDIT-${itemPath.split('/').at(-1).replace(/\.mjs$/, '').replaceAll('_', '-').toUpperCase()}`,
    version,
    itemPath,
    9,
    'AUTHORITATIVE_PROVISIONAL',
  ]),
]

const entryPaths = new Set(entries.map(([, , itemPath]) => itemPath))
const entryIds = new Set(entries.map(([id]) => id))
manifest.document_registry = manifest.document_registry.filter(item => !entryPaths.has(item.path) && !entryIds.has(item.document_id))

for (const [document_id, entryVersion, itemPath, precedence_rank, classification] of entries) {
  const bytes = await readFile(relativePath(...itemPath.split('/')))
  manifest.document_registry.push({
    document_id,
    version: entryVersion,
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
console.log(`Gate C0 independent audit manifest reconciled (${entries.length} audit entries; all authorities false)`)
