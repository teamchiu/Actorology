import { assert, branch, git, isAllowedReviewPath, lines, parent, sha256File } from './firebase-pilot-gate-c1-review-lib.mjs'

assert(await git(['branch', '--show-current']) === branch, 'BRANCH_MISMATCH')
assert(await git(['rev-parse', `${parent}^{commit}`]) === parent, 'PARENT_NOT_FOUND')

const protectedSpecs = [
  'src', 'functions/src', 'tests', 'firestore.rules', 'storage.rules', 'firebase.json', '.firebaserc',
  'package.json', 'package-lock.json', 'functions/package.json', 'functions/package-lock.json',
  '.env', '.env.development', '.env.production', '.env.pilot', '.env.example',
  'docs/actorlogy/firebase-pilot-gate-c0-implementation-audit',
  'artifacts/firebase-pilot-gate-c0-implementation-audit',
  'src/firebase/config.ts',
]
for (const spec of protectedSpecs) {
  const changed = lines(await git(['diff', '--name-only', `${parent}..HEAD`, '--', spec]))
  assert(changed.length === 0, `FROZEN_DIFF:${spec}:${changed.join(',')}`)
}

const committed = lines(await git(['diff', '--name-only', `${parent}..HEAD`]))
assert(committed.every(isAllowedReviewPath), `REVIEW_SCOPE_ESCAPE:${committed.filter(file => !isAllowedReviewPath(file)).join(',')}`)
const staged = lines(await git(['diff', '--cached', '--name-only']))
assert(staged.every(isAllowedReviewPath), 'STAGED_SCOPE_ESCAPE')
// Pre-existing tracked dirt is preserved by byte hash, never treated as review scope.
const preserved = {
  '.env.example': 'aaccea7dfe2290f4caa54f9e0b77ef5d13e780fe039532350188e5b42f8c60f0',
  'functions/lib/admin/setClaims.js': 'fb7a7d65a1fc4ef5849b191096584e1836f9ed23b17fc97be38bef8afa5fa1bc',
  'functions/lib/admin/setClaims.js.map': 'bf3447661a0c508a66bd5fc14b847f1040440fa085e47d958e06552239c5cfb9',
  'functions/lib/index.js': '6e4f5b95f89634692291cc6e9305d11a28fce5f8cb7d19d970042540d6c87207',
  'functions/lib/index.js.map': '71ef44ec967bf03a10a63d8178f36def8500271d3c0056015eff341b088ef933',
}
for (const [file, hash] of Object.entries(preserved)) assert(await sha256File(file) === hash, `PREEXISTING_DIRTY_CHANGED:${file}`)
const working = lines(await git(['diff', '--name-only', parent]))
assert(working.every(file => isAllowedReviewPath(file) || Object.hasOwn(preserved, file)), 'WORKTREE_SCOPE_ESCAPE')
const untracked = lines(await git(['ls-files', '--others', '--exclude-standard']))
assert(untracked.every(file => isAllowedReviewPath(file) || ['.agents/', 'agency-agents/', 'functions/lib/'].some(prefix => file.startsWith(prefix))), 'UNTRACKED_SCOPE_ESCAPE')
console.log(`Gate C1 scope PASS (${committed.length} committed; ${staged.length} staged; protected review diff 0; 5 pre-existing hashes preserved)`)
