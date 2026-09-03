import { readFile, writeFile } from 'node:fs/promises'
import { artifactPath, docsDirectory, expectedDocs, relativePath, sha256Bytes } from './firebase-pilot-gate-a-lib.mjs'

const manifestPath = relativePath('docs','actorlogy','spec-manifest.json')
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
const entries = [
  ['HUMAN-APPROVAL-029','1.0.0','docs/actorlogy/HUMAN-APPROVAL-029_v1.0.0_Gate-A1-Pilot-Cloud-Identity-Discovery.md',1,'AUTHORITATIVE_PRODUCT_DIRECTION'],
  ['GATE-A1-DISCOVERY-ARTIFACT','GATE-A1-0.1-DRAFT',artifactPath,9,'AUTHORITATIVE_PROVISIONAL'],
  ...expectedDocs.map(name => [`GATE-A1-${name.replace(/\.md$/,'').replaceAll('_','-')}`,'GATE-A1-0.1-DRAFT',`${docsDirectory}/${name}`,9,'AUTHORITATIVE_PROVISIONAL']),
  ['GATE-A1-LIB-SCRIPT','GATE-A1-0.1-DRAFT','scripts/firebase-pilot-gate-a-lib.mjs',9,'AUTHORITATIVE_PROVISIONAL'],
  ['GATE-A1-REPORT-SCRIPT','GATE-A1-0.1-DRAFT','scripts/firebase-pilot-gate-a-report.mjs',9,'AUTHORITATIVE_PROVISIONAL'],
  ['GATE-A1-VALIDATE-SCRIPT','GATE-A1-0.1-DRAFT','scripts/firebase-pilot-gate-a-validate.mjs',9,'AUTHORITATIVE_PROVISIONAL'],
  ['GATE-A1-SCOPE-SCRIPT','GATE-A1-0.1-DRAFT','scripts/firebase-pilot-gate-a-scope.mjs',9,'AUTHORITATIVE_PROVISIONAL'],
  ['GATE-A1-MANIFEST-SCRIPT','GATE-A1-0.1-DRAFT','scripts/firebase-pilot-gate-a-manifest.mjs',9,'AUTHORITATIVE_PROVISIONAL'],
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
for (const itemPath of ['AGENTS.override.md','docs/actorlogy/CODEX_HANDOFF.md']) {
  const entry = manifest.document_registry.find(item => item.path === itemPath)
  if (!entry) throw new Error(`MANIFEST_EXISTING_ENTRY_NOT_FOUND:${itemPath}`)
  entry.sha256 = sha256Bytes(await readFile(relativePath(...itemPath.split('/'))))
}
await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')
console.log(`Gate A1 manifest reconciled (${entries.length} entries; implementation/data authority false)`)
