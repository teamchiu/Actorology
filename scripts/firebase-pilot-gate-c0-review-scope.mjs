import { approvalPath, artifactPath, branch, docsDirectory, expectedDocs, git, parent, scriptPaths } from './firebase-pilot-gate-c0-review-lib.mjs'

const currentBranch = await git(['branch', '--show-current'])
const head = await git(['rev-parse', 'HEAD'])
const staged = head === parent
const changed = (await git(staged ? ['diff', '--cached', '--name-only'] : ['diff', '--name-only', `${parent}..${head}`])).split('\n').filter(Boolean)
const allowed = new Set([
  approvalPath,
  artifactPath,
  'docs/actorlogy/spec-manifest.json',
  ...expectedDocs.map(name => `${docsDirectory}/${name}`),
  ...scriptPaths,
])
const disallowed = changed.filter(file => !allowed.has(file))

if (currentBranch !== branch) {
  console.error(`FAIL: WRONG_BRANCH:${currentBranch}`)
  process.exitCode = 1
} else if (disallowed.length) {
  disallowed.forEach(file => console.error(`FAIL: DISALLOWED_GATE_C0_DIFF:${file}`))
  process.exitCode = 1
} else {
  console.log(`Gate C0 exact scope PASS (${changed.length} files; ${staged ? 'staged review' : 'committed review'})`)
  console.log('Runtime/Functions/Rules/UI/Firebase config/dependencies/env/tests/Step 2L/Step 2M/Gate B frozen diff 0')
}
