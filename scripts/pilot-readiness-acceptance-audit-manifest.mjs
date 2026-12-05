import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import {
  artifactDirectory,
  docsDirectory,
  relativePath,
  requiredDocs,
} from './pilot-readiness-acceptance-audit-lib.mjs'

const manifestPath = relativePath('docs', 'actorlogy', 'spec-manifest.json')
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const version = 'STEP-2L-AUDIT-1.0.0'
const artifacts = [
  'static-scope-hash-audit.json',
  'independent-negative-probes.json',
  'regression-results.json',
  'dependency-advisory-evidence.json',
  'final-acceptance-evidence.json',
]
const scripts = [
  'scripts/pilot-readiness-acceptance-audit-lib.mjs',
  'scripts/pilot-readiness-acceptance-audit-verify.mjs',
  'scripts/pilot-readiness-acceptance-audit-probes.mjs',
  'scripts/pilot-readiness-acceptance-audit-report.mjs',
  'scripts/pilot-readiness-acceptance-audit-manifest.mjs',
  'scripts/pilot-readiness-acceptance-audit-validate.mjs',
]
const entries = [
  ['HUMAN-APPROVAL-026', '1.0.0', 'docs/actorlogy/HUMAN-APPROVAL-026_v1.0.0_Step-2L-Local-Pilot-Readiness-Acceptance-Audit.md', 1, true],
  ...requiredDocs.map(name => [`STEP-2L-ACCEPTANCE-${name.replace(/\.md$/, '').replaceAll('_', '-')}`, version, `${docsDirectory}/${name}`, 9, false]),
  ...artifacts.map(name => [`STEP-2L-ACCEPTANCE-ARTIFACT-${name.replace(/\.json$/, '').replaceAll('_', '-').toUpperCase()}`, version, `${artifactDirectory}/${name}`, 9, false]),
  ...scripts.map(path => [`STEP-2L-ACCEPTANCE-${path.replaceAll('/', '-').replaceAll('.', '-').toUpperCase()}`, version, path, 9, false]),
]

const paths = new Set(entries.map(([, , path]) => path))
const ids = new Set(entries.map(([id]) => id))
manifest.document_registry = manifest.document_registry.filter(item => !paths.has(item.path) && !ids.has(item.document_id))
for (const [document_id, entryVersion, entryPath, precedence_rank, implementationAuthority] of entries) {
  manifest.document_registry.push({
    document_id,
    version: entryVersion,
    path: entryPath,
    classification: implementationAuthority ? 'AUTHORITATIVE_CONTRACT' : 'AUTHORITATIVE_PROVISIONAL',
    precedence_rank,
    implementation_authority: implementationAuthority,
    real_data_authorized: false,
    sha256: sha(await readFile(relativePath(...entryPath.split('/')))),
  })
}

for (const entryPath of ['AGENTS.override.md', 'docs/actorlogy/CODEX_HANDOFF.md']) {
  const entry = manifest.document_registry.find(item => item.path === entryPath)
  if (!entry) throw new Error(`MANIFEST_EXISTING_ENTRY_NOT_FOUND:${entryPath}`)
  entry.sha256 = sha(await readFile(relativePath(...entryPath.split('/'))))
}

await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')
console.log(`Step 2L acceptance manifest reconciled (${entries.length} entries; Production allowlist untouched)`)
