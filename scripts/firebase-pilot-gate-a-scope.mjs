import { git, loadDiscovery } from './firebase-pilot-gate-a-lib.mjs'

const discovery = await loadDiscovery()
const head = await git(['rev-parse','HEAD'])
const baseline = discovery.baseline
const diffArgs = head === baseline ? ['diff','--cached','--name-only'] : ['diff','--name-only',`${baseline}..${head}`]
const changed = (await git(diffArgs)).split('\n').filter(Boolean)
const allowed = file => [
  'AGENTS.override.md',
  'docs/actorlogy/CODEX_HANDOFF.md',
  'docs/actorlogy/HUMAN-APPROVAL-029_v1.0.0_Gate-A1-Pilot-Cloud-Identity-Discovery.md',
  'docs/actorlogy/spec-manifest.json',
].includes(file) ||
  file.startsWith('docs/actorlogy/firebase-pilot-gate-a/') ||
  file.startsWith('artifacts/firebase-pilot-gate-a/') ||
  /^scripts\/firebase-pilot-gate-a-[^/]+\.mjs$/.test(file)

const disallowed = changed.filter(file => !allowed(file))
if (disallowed.length) {
  disallowed.forEach(file => console.error(`FAIL: DISALLOWED_GATE_A1_DIFF:${file}`))
  process.exitCode = 1
} else {
  console.log(`Gate A1 exact scope PASS (${changed.length} files; ${head === baseline ? 'staged review' : 'committed review'})`)
  console.log('Runtime/Rules/UI/Firebase config and Production implementation_allowlist remain unchanged')
}
