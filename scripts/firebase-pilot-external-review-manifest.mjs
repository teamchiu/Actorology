import { readFile, writeFile } from 'node:fs/promises'
import { artifactDirectory, docsDirectory, expectedDocs, relativePath, sha256Bytes, sourcePath } from './firebase-pilot-external-review-lib.mjs'

const manifestPath = relativePath('docs','actorlogy','spec-manifest.json')
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
const entries = [
  ['HUMAN-APPROVAL-027','1.0.0','docs/actorlogy/HUMAN-APPROVAL-027_v1.0.0_Step-2M-Firebase-Pilot-Environment-External-Change-Authorization-Review.md',1,'AUTHORITATIVE_PRODUCT_DIRECTION'],
  ['HUMAN-APPROVAL-028','1.0.0','docs/actorlogy/HUMAN-APPROVAL-028_v1.0.0_Step-2M-External-Change-Gate-Decomposition-Correction.md',1,'AUTHORITATIVE_PRODUCT_DIRECTION'],
  ['AFECR-SOURCE','AFECR-0.1-DRAFT',sourcePath,9,'AUTHORITATIVE_PROVISIONAL'],
  ...expectedDocs.map(name => [`AFECR-${name.replace(/\.md$/,'').replaceAll('_','-')}`,'AFECR-0.1-DRAFT',`${docsDirectory}/${name}`,9,'AUTHORITATIVE_PROVISIONAL']),
  ['AFECR-SUMMARY-ARTIFACT','AFECR-0.1-DRAFT',`${artifactDirectory}/firebase-pilot-external-change-review.afecr-0.1-draft.json`,9,'AUTHORITATIVE_PROVISIONAL'],
  ['AFECR-DEPENDENCY-ARTIFACT','AFECR-0.1-DRAFT',`${artifactDirectory}/dependency-security-evidence.json`,9,'AUTHORITATIVE_PROVISIONAL'],
  ['AFECR-LIB-SCRIPT','AFECR-0.1-DRAFT','scripts/firebase-pilot-external-review-lib.mjs',9,'AUTHORITATIVE_PROVISIONAL'],
  ['AFECR-REPORT-SCRIPT','AFECR-0.1-DRAFT','scripts/firebase-pilot-external-review-report.mjs',9,'AUTHORITATIVE_PROVISIONAL'],
  ['AFECR-VALIDATE-SCRIPT','AFECR-0.1-DRAFT','scripts/firebase-pilot-external-review-validate.mjs',9,'AUTHORITATIVE_PROVISIONAL'],
  ['AFECR-SCOPE-SCRIPT','AFECR-0.1-DRAFT','scripts/firebase-pilot-external-review-scope.mjs',9,'AUTHORITATIVE_PROVISIONAL'],
  ['AFECR-MANIFEST-SCRIPT','AFECR-0.1-DRAFT','scripts/firebase-pilot-external-review-manifest.mjs',9,'AUTHORITATIVE_PROVISIONAL'],
]

const paths = new Set(entries.map(([, , itemPath]) => itemPath))
const ids = new Set(entries.map(([id]) => id))
manifest.document_registry = manifest.document_registry.filter(item => !paths.has(item.path) && !ids.has(item.document_id))
for (const [document_id, version, itemPath, precedence_rank, classification] of entries) {
  const bytes = await readFile(relativePath(...itemPath.split('/')))
  manifest.document_registry.push({
    document_id, version, path: itemPath, classification, precedence_rank,
    implementation_authority: false, real_data_authorized: false, sha256: sha256Bytes(bytes),
  })
}
for (const itemPath of ['AGENTS.override.md','docs/actorlogy/CODEX_HANDOFF.md']) {
  const entry = manifest.document_registry.find(item => item.path === itemPath)
  if (!entry) throw new Error(`MANIFEST_EXISTING_ENTRY_NOT_FOUND:${itemPath}`)
  entry.sha256 = sha256Bytes(await readFile(relativePath(...itemPath.split('/'))))
}
await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')
console.log(`AFECR manifest reconciled (${entries.length} Step 2M entries; implementation/data authority false)`)
