import { assert, branch, git, isAllowedAuditPath, lines, parent, target } from './firebase-pilot-gate-c0-audit-lib.mjs'

const currentBranch = await git(['branch', '--show-current'])
assert(currentBranch === branch, `AUDIT_BRANCH_MISMATCH:${currentBranch}`)

const targetParents = lines(await git(['show', '-s', '--format=%P', target]))
assert(targetParents.length === 1 && targetParents[0] === parent, 'TARGET_NOT_DIRECT_CHILD_OF_FROZEN_PARENT')

const targetPaths = lines(await git(['diff', '--name-only', `${parent}..${target}`]))
const approvedFunctional = new Set([
  'src/firebase/config.ts',
  'src/__tests__/gateC0AppCheckProvider.test.ts',
  'src/__tests__/gateC0ApiClient.test.ts',
])
const functional = targetPaths.filter(file =>
  file.startsWith('src/') || file.startsWith('functions/src/') ||
  ['firestore.rules', 'storage.rules', 'firebase.json', '.firebaserc', 'package.json', 'package-lock.json'].includes(file) ||
  file.startsWith('shared/') || file.startsWith('.env'),
)
assert(functional.length === 3, `FUNCTIONAL_PATH_COUNT:${functional.length}`)
assert(functional.every(file => approvedFunctional.has(file)), `UNAPPROVED_FUNCTIONAL_CHANGE:${functional.filter(file => !approvedFunctional.has(file)).join(',')}`)
assert([...approvedFunctional].every(file => functional.includes(file)), 'APPROVED_FUNCTIONAL_PATH_MISSING')

const protectedSpecs = [
  'functions/src', 'firestore.rules', 'storage.rules', 'firebase.json', '.firebaserc',
  'package.json', 'package-lock.json', 'functions/package.json', 'functions/package-lock.json',
  '.env', '.env.development', '.env.production', '.env.pilot', '.env.example', 'shared',
  'docs/actorlogy/firebase-pilot-local-readiness',
  'docs/actorlogy/firebase-pilot-external-change-review',
  'artifacts/firebase-pilot-gate-b-acceptance',
  'docs/actorlogy/firebase-pilot-gate-b-acceptance',
]
for (const spec of protectedSpecs) {
  const changed = lines(await git(['diff', '--name-only', `${parent}..${target}`, '--', spec]))
  assert(changed.length === 0, `PROTECTED_TARGET_DIFF:${spec}:${changed.join(',')}`)
}

const auditCommitPaths = lines(await git(['diff', '--name-only', `${target}..HEAD`]))
assert(auditCommitPaths.every(isAllowedAuditPath), `AUDIT_SCOPE_ESCAPE:${auditCommitPaths.filter(file => !isAllowedAuditPath(file)).join(',')}`)

console.log(`Gate C0 independent audit scope PASS (${targetPaths.length} implementation paths; ${auditCommitPaths.length} audit paths)`)
