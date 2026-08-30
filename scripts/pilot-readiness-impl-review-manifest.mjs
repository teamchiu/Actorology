import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { artifactDirectory, docsDirectory, expectedDocs, relativePath, sourcePath } from './pilot-readiness-impl-review-lib.mjs'

const manifestPath = relativePath('docs', 'actorlogy', 'spec-manifest.json')
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const entries = [
  ['HUMAN-APPROVAL-024', '1.0.0', 'docs/actorlogy/HUMAN-APPROVAL-024_v1.0.0_Step-2K-Pilot-Readiness-Implementation-Authorization-Review.md', 1],
  ['APRIR-SOURCE', 'APRIR-0.1-DRAFT', sourcePath, 9],
  ...expectedDocs.map(name => [`APRIR-${name.replace(/\.md$/, '').replaceAll('_', '-')}`, 'APRIR-0.1-DRAFT', `${docsDirectory}/${name}`, 9]),
  ['APRIR-SUMMARY-ARTIFACT', 'APRIR-0.1-DRAFT', `${artifactDirectory}/pilot-readiness-implementation-review.aprir-0.1-draft.json`, 9],
  ['APRIR-DEPENDENCY-ARTIFACT', 'APRIR-0.1-DRAFT', `${artifactDirectory}/dependency-advisory-evidence.json`, 9],
  ['APRIR-LIB-SCRIPT', 'APRIR-0.1-DRAFT', 'scripts/pilot-readiness-impl-review-lib.mjs', 9],
  ['APRIR-REPORT-SCRIPT', 'APRIR-0.1-DRAFT', 'scripts/pilot-readiness-impl-review-report.mjs', 9],
  ['APRIR-VALIDATE-SCRIPT', 'APRIR-0.1-DRAFT', 'scripts/pilot-readiness-impl-review-validate.mjs', 9],
  ['APRIR-MANIFEST-SCRIPT', 'APRIR-0.1-DRAFT', 'scripts/pilot-readiness-impl-review-manifest.mjs', 9],
]

const replaceablePaths = new Set(entries.map(([, , path]) => path))
const replaceableIds = new Set(entries.map(([id]) => id))
manifest.document_registry = manifest.document_registry.filter(item => !replaceablePaths.has(item.path) && !replaceableIds.has(item.document_id))
for (const [document_id, version, path, precedence_rank] of entries) {
  const bytes = await readFile(relativePath(...path.split('/')))
  manifest.document_registry.push({
    document_id,
    version,
    path,
    classification: 'AUTHORITATIVE_PROVISIONAL',
    precedence_rank,
    implementation_authority: false,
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
console.log(`APRIR manifest reconciled (${entries.length} Step 2K entries; authority flags false)`)
