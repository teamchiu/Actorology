import { loadReview, git } from './firebase-pilot-external-review-lib.mjs'

const review = await loadReview()
const head = await git(['rev-parse','HEAD'])
const baseline = review.baselines.step2LAcceptance
const diffArgs = head === baseline ? ['diff','--cached','--name-only'] : ['diff','--name-only',`${baseline}..${head}`]
const changed = (await git(diffArgs)).split('\n').filter(Boolean)
const allowed = file => [
  'AGENTS.override.md',
  'docs/actorlogy/CODEX_HANDOFF.md',
  'docs/actorlogy/HUMAN-APPROVAL-027_v1.0.0_Step-2M-Firebase-Pilot-Environment-External-Change-Authorization-Review.md',
  'docs/actorlogy/spec-manifest.json',
].includes(file) ||
  file.startsWith('shared/firebase-pilot-external-change-review/') ||
  file.startsWith('docs/actorlogy/firebase-pilot-external-change-review/') ||
  file.startsWith('artifacts/firebase-pilot-external-change-review/') ||
  /^scripts\/firebase-pilot-external-review-[^/]+\.mjs$/.test(file)

const disallowed = changed.filter(file => !allowed(file))
if (disallowed.length) {
  disallowed.forEach(file => console.error(`FAIL: DISALLOWED_STEP2M_DIFF:${file}`))
  process.exitCode = 1
} else {
  console.log(`Step 2M exact scope PASS (${changed.length} files; ${head === baseline ? 'staged review' : 'committed review'})`)
  console.log('Production implementation_allowlist remains outside the Step 2M candidate and unchanged')
}
