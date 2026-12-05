import { approvalPaths, baseline, git } from './firebase-pilot-gate-b-audit-lib.mjs'

const head = await git(['rev-parse', 'HEAD'])
const diffArgs = head === baseline ? ['diff', '--cached', '--name-only'] : ['diff', '--name-only', `${baseline}..${head}`]
const changed = (await git(diffArgs)).split('\n').filter(Boolean)
const approvals = new Set(approvalPaths)
const allowed = file => [
  'AGENTS.override.md',
  'docs/actorlogy/CODEX_HANDOFF.md',
  'docs/actorlogy/spec-manifest.json',
].includes(file) || approvals.has(file) ||
  file.startsWith('docs/actorlogy/firebase-pilot-gate-b-acceptance/') ||
  file.startsWith('artifacts/firebase-pilot-gate-b-acceptance/') ||
  /^scripts\/firebase-pilot-gate-b-audit-[^/]+\.mjs$/.test(file)

const disallowed = changed.filter(file => !allowed(file))
if (disallowed.length) {
  disallowed.forEach(file => console.error(`FAIL: DISALLOWED_GATE_B_AUDIT_DIFF:${file}`))
  process.exitCode = 1
} else {
  console.log(`Gate B audit exact scope PASS (${changed.length} files; ${head === baseline ? 'staged review' : 'committed review'})`)
  console.log('Runtime/Rules/UI/Firebase config/dependencies/Step 2L/Step 2M frozen sources unchanged')
}
