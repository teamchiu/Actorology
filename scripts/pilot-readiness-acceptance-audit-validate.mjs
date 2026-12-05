import { access, readFile } from 'node:fs/promises'
import {
  allowedAuditPath,
  artifactDirectory,
  auditBranch,
  commitJson,
  docsDirectory,
  frozenPaths,
  functionalScope,
  git,
  gitBytes,
  normalizePaths,
  readJson,
  relativePath,
  requiredDocs,
  sha256,
  step2K,
  step2L,
  unrelatedPreservedDirtyPath,
} from './pilot-readiness-acceptance-audit-lib.mjs'

const failures = []
const assert = (condition, message) => { if (!condition) failures.push(message) }
const exists = async relative => access(relativePath(...relative.split('/'))).then(() => true, () => false)

assert(git(['branch', '--show-current']) === auditBranch, 'AUDIT_BRANCH_MISMATCH')
assert(git(['rev-parse', step2K]) === step2K, 'STEP2K_BASELINE_MISMATCH')
assert(git(['rev-parse', step2L]) === step2L, 'STEP2L_IMPLEMENTATION_MISMATCH')

const tracked = normalizePaths(git(['diff', '--name-only', step2L]))
const untracked = normalizePaths(git(['ls-files', '--others', '--exclude-standard']))
const owned = [...new Set([...tracked, ...untracked])].filter(relative => !unrelatedPreservedDirtyPath(relative))
const outside = owned.filter(relative => !allowedAuditPath(relative))
assert(outside.length === 0, `AUDIT_SCOPE_VIOLATION:${outside.join(',')}`)

const protectedPaths = [
  ...functionalScope,
  ...frozenPaths,
  'tests',
  'src',
  'functions/src',
  'firestore.rules',
  'storage.rules',
  'firebase.json',
  '.firebaserc',
  'package.json',
  'package-lock.json',
  'functions/package.json',
  'functions/package-lock.json',
  'playwright.pilot-hosted.config.ts',
]
const protectedTracked = normalizePaths(git(['diff', '--name-only', step2L, '--', ...protectedPaths]))
const protectedUntracked = normalizePaths(git(['ls-files', '--others', '--exclude-standard', '--', ...protectedPaths]))
assert(protectedTracked.length === 0 && protectedUntracked.length === 0,
  `RUNTIME_TEST_FROZEN_DIFF:${[...protectedTracked, ...protectedUntracked].join(',')}`)

for (const relative of [...functionalScope, ...frozenPaths]) {
  const current = await readFile(relativePath(...relative.split('/')))
  assert(current.equals(gitBytes(['show', `${step2L}:${relative}`])), `STEP2L_HASH_PIN_MISMATCH:${relative}`)
}

const staticAudit = await readJson(`${artifactDirectory}/static-scope-hash-audit.json`)
const probes = await readJson(`${artifactDirectory}/independent-negative-probes.json`)
const regressions = await readJson(`${artifactDirectory}/regression-results.json`)
const dependencies = await readJson(`${artifactDirectory}/dependency-advisory-evidence.json`)
const finalEvidence = await readJson(`${artifactDirectory}/final-acceptance-evidence.json`)
assert(staticAudit.status === 'PASS' && staticAudit.counts.failed === 0, 'STATIC_SCOPE_HASH_AUDIT_NOT_PASS')
assert(probes.status === 'PASS' && probes.counts.total >= 10 && probes.counts.failed === 0, 'INDEPENDENT_NEGATIVE_PROBES_NOT_PASS')
assert(probes.externalNetworkExecutionCount === 0 && probes.firebaseExternalAccessCount === 0 && probes.iamChangeCount === 0, 'PROBE_EXTERNAL_CHANGE_NONZERO')
assert(regressions.status === 'PASS', 'REGRESSION_STATUS_NOT_PASS')
assert(regressions.step2IFunctionsEmulator.passed === 14 && regressions.step2IFunctionsEmulator.failed === 0, 'STEP2I_FUNCTIONS_NOT_14_14')
assert(regressions.step2IRulesEmulator.passed === 7 && regressions.step2IRulesEmulator.failed === 0, 'STEP2I_RULES_NOT_7_7')
assert(regressions.step2FOfficialEmulator.passed === 38 && regressions.step2FOfficialEmulator.failed === 0, 'STEP2F_NOT_38_38')
assert(regressions.step2FIndependentReaudit.candidateOnlyObserved === 0, 'CANDIDATE_ONLY_NONZERO')
assert(regressions.step2LLocalTests.testsPassed === 30 && regressions.step2LLocalTests.failed === 0, 'STEP2L_LOCAL_NOT_30_30')
assert(regressions.unit.testsPassed === 329 && regressions.unit.failed === 0, 'UNIT_NOT_329_0')
assert(['lint', 'frontendBuild', 'functionsBuild'].every(key => regressions[key] === 'PASS'), 'BUILD_OR_LINT_NOT_PASS')
assert(regressions.step2LExactScopeValidator.status === 'PASS', 'STEP2L_EXACT_SCOPE_VALIDATOR_NOT_PASS')
assert(dependencies.step2KToStep2L.rootDependencyVersionChanges === 0 &&
  dependencies.step2KToStep2L.functionsDependencyVersionChanges === 0 &&
  dependencies.step2KToStep2L.rootLockfileChanges === 0 &&
  dependencies.step2KToStep2L.functionsLockfileChanges === 0, 'DEPENDENCY_ISOLATION_NOT_ZERO')
assert(finalEvidence.finalGate === 'STEP 2L LOCAL PILOT READINESS ACCEPTANCE AUDIT PASS', 'FINAL_GATE_INVALID')
assert(finalEvidence.frozenState === 'STEP 2L FINAL ACCEPTED AND FROZEN', 'FROZEN_STATE_INVALID')
assert(Object.values(finalEvidence.authorization).every(value => value === 'NOT ACTIVE'), 'EXTERNAL_AUTHORIZATION_ACTIVE')

for (const name of requiredDocs) assert(await exists(`${docsDirectory}/${name}`), `ACCEPTANCE_DOC_MISSING:${name}`)
for (const name of [
  'static-scope-hash-audit.json', 'independent-negative-probes.json', 'regression-results.json',
  'dependency-advisory-evidence.json', 'final-acceptance-evidence.json',
]) assert(await exists(`${artifactDirectory}/${name}`), `ACCEPTANCE_ARTIFACT_MISSING:${name}`)

const manifest = await readJson('docs/actorlogy/spec-manifest.json')
const paths = manifest.document_registry.map(item => item.path)
const ids = manifest.document_registry.map(item => item.document_id)
assert(new Set(paths).size === paths.length, 'MANIFEST_DUPLICATE_PATH')
assert(new Set(ids).size === ids.length, 'MANIFEST_DUPLICATE_ID')
assert(paths.every(item => !/^(?:[A-Za-z]:[\\/]|\/)/.test(item)), 'MANIFEST_ABSOLUTE_PATH')
for (const item of manifest.document_registry) {
  if (!await exists(item.path)) failures.push(`MANIFEST_MISSING:${item.path}`)
  else if (sha256(await readFile(relativePath(...item.path.split('/')))) !== item.sha256) failures.push(`MANIFEST_SHA_MISMATCH:${item.path}`)
}
for (const required of [
  'docs/actorlogy/HUMAN-APPROVAL-026_v1.0.0_Step-2L-Local-Pilot-Readiness-Acceptance-Audit.md',
  ...requiredDocs.map(name => `${docsDirectory}/${name}`),
]) assert(paths.includes(required), `MANIFEST_REGISTRATION_MISSING:${required}`)
const step2KManifest = commitJson(step2K, 'docs/actorlogy/spec-manifest.json')
const step2LManifest = commitJson(step2L, 'docs/actorlogy/spec-manifest.json')
assert(JSON.stringify(manifest.implementation_allowlist) === JSON.stringify(step2KManifest.implementation_allowlist), 'PRODUCTION_ALLOWLIST_CHANGED_FROM_STEP2K')
assert(JSON.stringify(manifest.implementation_allowlist) === JSON.stringify(step2LManifest.implementation_allowlist), 'PRODUCTION_ALLOWLIST_CHANGED_FROM_STEP2L')

if (failures.length) {
  console.error(`Step 2L acceptance validation FAIL (${failures.length})`)
  for (const failure of failures) console.error(`- ${failure}`)
  process.exit(1)
}
console.log(`Step 2L acceptance validation PASS (${probes.counts.passed} independent probes; ${staticAudit.counts.passed} direct/hash checks)`)
console.log('Runtime/Test/package/Rules/Firebase/frozen diff 0; Manifest duplicate/missing/SHA mismatch 0')
console.log('External Firebase/IAM/Hosted/Production/deploy/push actions 0; Production implementation_allowlist unchanged')
