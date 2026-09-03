import { approvalPath, artifactPath, branch, candidateChangedPaths, docsDirectory, expectedDocs, git, runtimePath, scriptPaths, testPaths } from './firebase-pilot-gate-c0-implementation-lib.mjs'

const currentBranch = await git(['branch', '--show-current'])
const changed = await candidateChangedPaths()
const allowed = new Set([
  'AGENTS.override.md',
  'docs/actorlogy/CODEX_HANDOFF.md',
  'docs/actorlogy/spec-manifest.json',
  approvalPath,
  artifactPath,
  runtimePath,
  ...testPaths,
  ...expectedDocs.map(name => `${docsDirectory}/${name}`),
  ...scriptPaths,
])
const disallowed = changed.filter(file => !allowed.has(file))

if (currentBranch !== branch) {
  console.error(`FAIL: WRONG_BRANCH:${currentBranch}`)
  process.exitCode = 1
} else if (disallowed.length) {
  disallowed.forEach(file => console.error(`FAIL: DISALLOWED_GATE_C0_IMPLEMENTATION_DIFF:${file}`))
  process.exitCode = 1
} else {
  console.log(`Gate C0 implementation exact scope PASS (${changed.length} files)`)
  console.log('Functions/Rules/Firebase config files/dependencies/env/shared/Step 2L/Step 2M/Gate B diff 0')
}
