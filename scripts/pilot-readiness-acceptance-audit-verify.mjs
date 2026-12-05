import { mkdir, readFile, writeFile } from 'node:fs/promises'
import {
  allowedAuditPath,
  artifactDirectory,
  auditBranch,
  commitJson,
  expectedSecurityEvents,
  frozenPaths,
  functionalScope,
  git,
  gitBytes,
  normalizePaths,
  readJson,
  readText,
  relativePath,
  sha256,
  step2K,
  step2L,
  unrelatedPreservedDirtyPath,
} from './pilot-readiness-acceptance-audit-lib.mjs'

const checks = []
const check = (id, passed, detail) => checks.push({ id, status: passed ? 'PASS' : 'FAIL', detail })

check('AUTHORIZATION_DOCUMENT_PRESENT', git(['status', '--short', '--', 'docs/actorlogy/HUMAN-APPROVAL-026_v1.0.0_Step-2L-Local-Pilot-Readiness-Acceptance-Audit.md']).length > 0,
  'HUMAN-APPROVAL-026 working-tree document present')
const approval = await readText('docs/actorlogy/HUMAN-APPROVAL-026_v1.0.0_Step-2L-Local-Pilot-Readiness-Acceptance-Audit.md')
const override = await readText('AGENTS.override.md')
const handoff = await readText('docs/actorlogy/CODEX_HANDOFF.md')
check('AUTHORIZATION_ACTIVE', approval.includes('**상태:** ACTIVE'), 'HUMAN-APPROVAL-026 ACTIVE')
check('AUDIT_OVERRIDE_ACTIVE', override.startsWith('<!-- ACTORLOGY_STEP_2L_LOCAL_ACCEPTANCE_AUDIT_OVERRIDE -->'), 'top-level override marker')
check('AUDIT_HANDOFF_ACTIVE', handoff.startsWith('<!-- ACTORLOGY_STEP_2L_LOCAL_ACCEPTANCE_AUDIT_HANDOFF -->'), 'top-level handoff marker')
check('BASELINE_EXISTS', git(['rev-parse', step2K]) === step2K, step2K)
check('IMPLEMENTATION_EXISTS', git(['rev-parse', step2L]) === step2L, step2L)
check('AUDIT_BRANCH', git(['branch', '--show-current']) === auditBranch, auditBranch)

const implementationFunctional = normalizePaths(git([
  'diff', '--name-only', `${step2K}..${step2L}`, '--',
  'functions/src', 'src', 'tests', 'package.json', 'package-lock.json',
  'functions/package.json', 'functions/package-lock.json', 'playwright.pilot-hosted.config.ts',
  'firestore.rules', 'storage.rules', 'firebase.json', '.firebaserc',
]))
check('APRIR_DIRECT_FUNCTIONAL_SCOPE', JSON.stringify(implementationFunctional) === JSON.stringify(functionalScope),
  implementationFunctional.join(','))

const aprir = await readJson('shared/pilot-readiness-implementation-review/pilot-readiness-implementation-review.v0.1.json')
const candidate = aprir.implementationAllowlistCandidate
const candidatePaths = new Set([
  ...candidate.allowedExistingFiles,
  ...candidate.allowedNewFiles,
  ...candidate.allowedTestFiles,
])
check('APRIR_CANDIDATE_MATRIX_COVERAGE', implementationFunctional.every(relative => candidatePaths.has(relative)),
  `${implementationFunctional.filter(relative => !candidatePaths.has(relative)).join(',') || 'outside=0'}`)

const auditFunctionalTracked = normalizePaths(git([
  'diff', '--name-only', step2L, '--',
  'functions/src', 'src', 'tests', 'package.json', 'package-lock.json', 'functions/package.json',
  'functions/package-lock.json', 'playwright.pilot-hosted.config.ts', 'firestore.rules', 'storage.rules',
  'firebase.json', '.firebaserc',
]))
const auditFunctionalUntracked = normalizePaths(git([
  'ls-files', '--others', '--exclude-standard', '--',
  'functions/src', 'src', 'tests', 'package.json', 'package-lock.json', 'functions/package.json',
  'functions/package-lock.json', 'playwright.pilot-hosted.config.ts', 'firestore.rules', 'storage.rules',
  'firebase.json', '.firebaserc',
]))
check('AUDIT_BRANCH_RUNTIME_TEST_DIFF_ZERO', auditFunctionalTracked.length === 0 && auditFunctionalUntracked.length === 0,
  [...auditFunctionalTracked, ...auditFunctionalUntracked].join(',') || '0')

const tracked = normalizePaths(git(['diff', '--name-only', step2L]))
const untracked = normalizePaths(git(['ls-files', '--others', '--exclude-standard']))
const auditOwned = [...new Set([...tracked, ...untracked])].filter(relative => !unrelatedPreservedDirtyPath(relative))
const auditOutside = auditOwned.filter(relative => !allowedAuditPath(relative))
check('AUDIT_ONLY_PATH_SCOPE', auditOutside.length === 0, auditOutside.join(',') || 'outside=0')

const runtimePins = {}
for (const relative of functionalScope) {
  const current = await readFile(relativePath(...relative.split('/')))
  const expected = gitBytes(['show', `${step2L}:${relative}`])
  runtimePins[relative] = sha256(current)
  check(`STEP2L_PIN:${relative}`, current.equals(expected), runtimePins[relative])
}

const frozenPins = {}
for (const relative of frozenPaths) {
  const current = await readFile(relativePath(...relative.split('/')))
  const expected = gitBytes(['show', `${step2L}:${relative}`])
  frozenPins[relative] = sha256(current)
  check(`FROZEN_PIN:${relative}`, current.equals(expected), frozenPins[relative])
}

const step2KPackage = commitJson(step2K, 'package.json')
const step2LPackage = commitJson(step2L, 'package.json')
const step2KFunctionsPackage = commitJson(step2K, 'functions/package.json')
const step2LFunctionsPackage = commitJson(step2L, 'functions/package.json')
check('ROOT_DEPENDENCY_VERSIONS_UNCHANGED',
  JSON.stringify(step2KPackage.dependencies) === JSON.stringify(step2LPackage.dependencies) &&
  JSON.stringify(step2KPackage.devDependencies) === JSON.stringify(step2LPackage.devDependencies),
  '7b13c4a..74cf9ae dependency maps identical')
check('FUNCTIONS_DEPENDENCY_VERSIONS_UNCHANGED',
  JSON.stringify(step2KFunctionsPackage.dependencies) === JSON.stringify(step2LFunctionsPackage.dependencies) &&
  JSON.stringify(step2KFunctionsPackage.devDependencies) === JSON.stringify(step2LFunctionsPackage.devDependencies) &&
  JSON.stringify(step2KFunctionsPackage.overrides) === JSON.stringify(step2LFunctionsPackage.overrides),
  'functions dependency maps and overrides identical')
for (const relative of ['package-lock.json', 'functions/package-lock.json']) {
  check(`LOCKFILE_UNCHANGED:${relative}`, gitBytes(['show', `${step2K}:${relative}`]).equals(gitBytes(['show', `${step2L}:${relative}`])),
    sha256(gitBytes(['show', `${step2L}:${relative}`])))
}
for (const dependency of ['react-router', 'react-router-dom', 'firebase-admin', '@google-cloud/storage', 'fast-xml-parser']) {
  const before = git(['show', `${step2K}:package-lock.json`]).match(new RegExp(`node_modules/${dependency.replace('/', '\\/')}[\\s\\S]{0,220}?\"version\": \\"([^\\"]+)\\"`))?.[1] ??
    git(['show', `${step2K}:functions/package-lock.json`]).match(new RegExp(`node_modules/${dependency.replace('/', '\\/')}[\\s\\S]{0,220}?\"version\": \\"([^\\"]+)\\"`))?.[1] ?? 'NOT_INSTALLED'
  const after = git(['show', `${step2L}:package-lock.json`]).match(new RegExp(`node_modules/${dependency.replace('/', '\\/')}[\\s\\S]{0,220}?\"version\": \\"([^\\"]+)\\"`))?.[1] ??
    git(['show', `${step2L}:functions/package-lock.json`]).match(new RegExp(`node_modules/${dependency.replace('/', '\\/')}[\\s\\S]{0,220}?\"version\": \\"([^\\"]+)\\"`))?.[1] ?? 'NOT_INSTALLED'
  check(`DEPENDENCY_PIN:${dependency}`, before === after, `${before} -> ${after}`)
}

const gate = await readText('functions/src/pilotReadiness/pilotGate.ts')
const middleware = await readText('functions/src/middleware.ts')
const apiClient = await readText('src/api/apiClient.ts')
const submission = await readText('src/services/checkinSubmission.ts')
const queue = await readText('src/stores/useOfflineQueueStore.ts')
const retentionPolicy = await readText('functions/src/pilotReadiness/retentionPolicy.ts')
const retentionJob = await readText('functions/src/pilotReadiness/retentionJob.ts')
const securityEvent = await readText('functions/src/pilotReadiness/securityEvent.ts')
const hostedFixture = await readText('tests/e2e/support/pilotSyntheticFixture.ts')
const legacyRoute = await readText('functions/src/routes/me.ts')

check('REPLAY_DEFAULT_OFF_SOURCE', gate.includes("requested !== 'true'") && gate.includes('pilotReplayProtectionEnabled: false'), 'server-only default OFF')
check('PILOT_PROJECT_UNRESOLVED_SOURCE', gate.includes('pilotProjectConfigured: false as const'), 'pilotProjectConfigured=false')
check('HOSTED_E2E_FALSE_SOURCE', gate.includes('hostedAppCheckE2EPassed: false as const'), 'hostedAppCheckE2EPassed=false')
check('PRODUCTION_ACTIVATION_PATH_ZERO', !gate.includes('pilotReplayProtectionEnabled: true') && !gate.includes('productionPilotEligible: true'), 'no true production state')
check('CONSUME_TRUE_SOURCE', middleware.includes('verifyToken(appCheckToken, { consume: true })'), 'consume=true')
check('CALLER_HEADER_SPOOF_REMOVED', apiClient.includes("name.toLowerCase() === 'x-firebase-appcheck'") && apiClient.includes('delete headers[name]'), 'caller header deleted')
check('TOKEN_ACQUIRED_BEFORE_NETWORK_ATTEMPT', apiClient.indexOf('await getLimitedUseAppCheckToken()') > -1 && apiClient.indexOf('await getLimitedUseAppCheckToken()') < apiClient.indexOf('await fetch('), 'acquisition precedes fetch')
check('RETRY_REENTERS_ACQUISITION_PATH', queue.includes('await submitDailyCheck(') && submission.includes("appCheckTokenMode: 'pilot-limited-use-candidate'") && apiClient.includes('await getLimitedUseAppCheckToken()'), 'flush -> submit -> apiClient -> limited token')
check('OFFLINE_TOKEN_PERSISTENCE_GUARD', queue.includes('containsAppCheckToken(payload)') && queue.includes('OFFLINE_QUEUE_TOKEN_PERSISTENCE_BLOCKED'), 'pre-persistence rejection')

check('RETENTION_EXECUTION_FALSE', retentionPolicy.includes('RETENTION_EXECUTION_ENABLED = false'), 'false')
check('RETENTION_90_UTC', retentionPolicy.includes('setUTCDate(deadline.getUTCDate() + 90)'), 'UTC calendar +90')
check('RETENTION_FIREBASE_IMPORT_ACCESS_ZERO', !/(firebase-admin|firebase\/|getFirestore\(|\.collection\(|\.doc\(|\.delete\()/i.test(`${retentionPolicy}\n${retentionJob}`), 'Firebase/Firestore/delete API tokens absent')
check('RETENTION_DESTRUCTIVE_EXPORT_ZERO', !/\b(?:onSchedule|onCall|onRequest)\s*\(/.test(`${retentionPolicy}\n${retentionJob}`), 'no deployed trigger')

const eventLiterals = [...securityEvent.matchAll(/^  '([A-Z_]+)',$/gm)].map(match => match[1])
check('SECURITY_EVENT_EXACT_SET', JSON.stringify(eventLiterals) === JSON.stringify(expectedSecurityEvents), eventLiterals.join(','))
check('SECURITY_EVENT_WILDCARD_ZERO', !/\*|wildcard/i.test(securityEvent), 'no wildcard event type')
check('SECURITY_EXTERNAL_DELIVERY_ZERO', securityEvent.includes("externalDelivery: 'NONE_LOCAL_ONLY'"), 'NONE_LOCAL_ONLY')
check('SECURITY_DESTRUCTIVE_ACTION_FALSE', securityEvent.includes('automaticDestructiveAction: false'), 'false')

for (let index = 1; index <= 6; index += 1) check(`HOSTED_CASE_${index}`, hostedFixture.includes(`HOSTED-0${index}`), `HOSTED-0${index}`)
check('HOSTED_EXTERNAL_EXECUTION_NOT_RUN', hostedFixture.includes('NOT_RUN_EXTERNAL_AUTHORIZATION_REQUIRED'), 'NOT_RUN_EXTERNAL_AUTHORIZATION_REQUIRED')

check('LEGACY_ROUTE_UNCHANGED_BY_STEP2L', gitBytes(['show', `${step2K}:functions/src/routes/me.ts`]).equals(gitBytes(['show', `${step2L}:functions/src/routes/me.ts`])), 'byte-identical')
check('LEGACY_TRANSACTION_BEFORE_CANONICAL', legacyRoute.indexOf('await db().runTransaction') < legacyRoute.lastIndexOf('await runCanonicalAfterLegacySuccess()'), 'awaited transaction precedes candidate')
check('CANDIDATE_ONLY_PREVENTION_SOURCE', legacyRoute.includes('legacyCommitted: true') && legacyRoute.includes('candidateCommitted: false'), 'post-Legacy reconciliation only')

const rulesDiff = normalizePaths(git(['diff', '--name-only', `${step2K}..${step2L}`, '--', 'firestore.rules', 'storage.rules']))
check('RULES_DIFF_ZERO', rulesDiff.length === 0, rulesDiff.join(',') || '0')
const uiFiles = normalizePaths(git(['ls-files', 'src/routes', 'src/components']))
const uiText = (await Promise.all(uiFiles.map(relative => readFile(relativePath(...relative.split('/')), 'utf8')))).join('\n')
check('CANONICAL_DIRECT_READ_UI_ZERO', !/__emulator_canonical|canonical[-_ ]?read/i.test(uiText), '0')
check('BODY_REMAINS_BLOCKED', aprir.boundaries.bodyAnswered === 'BLOCKED', aprir.boundaries.bodyAnswered)
check('SUPPORT_REMAINS_DEFERRED', aprir.boundaries.support === 'DEFERRED', aprir.boundaries.support)

const manifest = await readJson('docs/actorlogy/spec-manifest.json')
const step2KManifest = commitJson(step2K, 'docs/actorlogy/spec-manifest.json')
const step2LManifest = commitJson(step2L, 'docs/actorlogy/spec-manifest.json')
check('PRODUCTION_ALLOWLIST_UNCHANGED_FROM_STEP2K', JSON.stringify(manifest.implementation_allowlist) === JSON.stringify(step2KManifest.implementation_allowlist), 'exact JSON equality')
check('PRODUCTION_ALLOWLIST_UNCHANGED_FROM_STEP2L', JSON.stringify(manifest.implementation_allowlist) === JSON.stringify(step2LManifest.implementation_allowlist), 'exact JSON equality')

const output = {
  evidenceId: 'STEP-2L-LOCAL-PILOT-READINESS-ACCEPTANCE-STATIC-AUDIT',
  version: '1.0.0',
  date: '2026-09-01',
  step2K,
  step2L,
  branch: auditBranch,
  status: checks.every(item => item.status === 'PASS') ? 'PASS' : 'FAIL',
  counts: {
    passed: checks.filter(item => item.status === 'PASS').length,
    failed: checks.filter(item => item.status === 'FAIL').length,
  },
  implementationFunctional,
  auditOwned,
  preservedDirty: [...new Set([...tracked, ...untracked])].filter(unrelatedPreservedDirtyPath),
  runtimePins,
  frozenPins,
  checks,
}
await mkdir(relativePath(...artifactDirectory.split('/')), { recursive: true })
await writeFile(relativePath(...artifactDirectory.split('/'), 'static-scope-hash-audit.json'), `${JSON.stringify(output, null, 2)}\n`, 'utf8')
console.log(`Step 2L direct scope/hash audit ${output.status} (${output.counts.passed} PASS, ${output.counts.failed} FAIL)`)
if (output.status !== 'PASS') {
  for (const item of checks.filter(item => item.status === 'FAIL')) console.error(`- ${item.id}: ${item.detail}`)
  process.exit(1)
}
