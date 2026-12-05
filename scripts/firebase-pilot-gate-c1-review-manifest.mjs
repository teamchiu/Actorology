import { readFile, writeFile } from 'node:fs/promises'
import {
  approvalPath, artifactPath, docsDirectory, expectedDocs, relativePath,
  scriptPaths, sha256Bytes, version,
} from './firebase-pilot-gate-c1-review-lib.mjs'

const manifestPath = relativePath('docs', 'actorlogy', 'spec-manifest.json')
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
const entries = [
  ['HUMAN-APPROVAL-042', '1.0.0', approvalPath, 1, 'AUTHORITATIVE_PRODUCT_DIRECTION'],
  ['GATE-C1-REVIEW-ARTIFACT', version, artifactPath, 9, 'AUTHORITATIVE_PROVISIONAL'],
  ...expectedDocs.map(name => [`GATE-C1-REVIEW-${name.replace(/\.md$/, '').replaceAll('_', '-')}`, version, `${docsDirectory}/${name}`, 9, 'AUTHORITATIVE_PROVISIONAL']),
  ...scriptPaths.map(file => [`GATE-C1-REVIEW-${file.split('/').at(-1).replace(/\.mjs$/, '').replaceAll('_', '-').toUpperCase()}`, version, file, 9, 'AUTHORITATIVE_PROVISIONAL']),
]
const paths = new Set(entries.map(([, , file]) => file))
const ids = new Set(entries.map(([id]) => id))
manifest.document_registry = manifest.document_registry.filter(item => !paths.has(item.path) && !ids.has(item.document_id))
for (const [document_id, entryVersion, file, precedence_rank, classification] of entries) {
  manifest.document_registry.push({
    document_id, version: entryVersion, path: file, classification, precedence_rank,
    implementation_authority: false, real_data_authorized: false,
    external_change_authority: false,
    sha256: sha256Bytes(await readFile(relativePath(...file.split('/')))),
  })
}
for (const file of ['AGENTS.override.md', 'docs/actorlogy/CODEX_HANDOFF.md']) {
  const entry = manifest.document_registry.find(item => item.path === file)
  if (!entry) throw new Error(`MANIFEST_EXISTING_ENTRY_NOT_FOUND:${file}`)
  entry.sha256 = sha256Bytes(await readFile(relativePath(...file.split('/'))))
}
await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')
console.log(`Gate C1 review manifest reconciled (${entries.length} review entries; all authorities false)`)
