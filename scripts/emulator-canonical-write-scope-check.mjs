import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const baseline = 'a3676cc'
const implementationHead = '331ac8d'
const orderingCorrectionBaseline = '6477fce'
const orderingCorrectionHead = '41e7528'
const errors = []

const approvedRuntimeFiles = new Set([
  'functions/src/routes/me.ts',
  'functions/src/writePath/__tests__/canonicalWrite.emulator.test.ts',
  'functions/src/writePath/auditEvent.ts',
  'functions/src/writePath/canonicalIdempotency.ts',
  'functions/src/writePath/canonicalValidator.ts',
  'functions/src/writePath/canonicalWriteCoordinator.ts',
  'functions/src/writePath/featureGates.ts',
  'functions/src/writePath/reconciliation.ts',
  'functions/src/writePath/serverAuthorityGate.ts',
  'functions/src/writePath/types.ts',
  'package.json',
])

const implementationPins = {
  'functions/src/writePath/auditEvent.ts': 'fe0af20bcee73f862a79f3bef17dfea78aabcd258106f78375d1b0bf8644fe86',
  'functions/src/writePath/canonicalIdempotency.ts': 'd307b0f73cda87ab752402f25ff334b53dbb93a7d7516317279f3ac23608637b',
  'functions/src/writePath/canonicalValidator.ts': 'dc152dd5aa934592c578766a58175559a066522f3c150e58d364d5eb26250f8b',
  'functions/src/writePath/canonicalWriteCoordinator.ts': 'f49e8b3457d0e7c7d23c93bb171b85ee3c430f4f071319a8e58d56ed3ae92373',
  'functions/src/writePath/featureGates.ts': '63e7f10d2dee0914a08d7f68ec635b0dcc3bc727a1509819eb58e9212d49a479',
  'functions/src/writePath/reconciliation.ts': '627d54d8339c537afba329f92224141a4cb6691beafd08842800a249fef7bfe3',
  'functions/src/writePath/serverAuthorityGate.ts': '6fa93805a6c8c436421924b5555beff9aea4c8ce22c1399e9e91bdef5e970d0b',
  'functions/src/writePath/types.ts': 'c65c6baf3aaa728372958d95562d555a3c44f9d0b4c5b58b2367905e66dbd3cc',
}

const orderingCorrectionPins = {
  'functions/src/routes/me.ts': 'a5735305d6dba10b69d6e320e9db0f4d73328a333632f91badc10e0d459466d7',
  'functions/src/writePath/__tests__/canonicalWrite.emulator.test.ts': 'e19a957daf2e161f912059144d024b89107501b6b891f5d4ce0dd61e1dae1456',
}

const frozenPaths = [
  'shared/measurement-registry',
  'shared/runtime-data-contract',
  'shared/questionnaire-definition',
  'shared/runtime-read-adapter',
  'shared/shadow-compatibility',
  'shared/write-migration-design',
  'shared/write-path-implementation-review',
]

function git(args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
}

function sha256Bytes(value) {
  return createHash('sha256').update(value).digest('hex')
}

async function sha256File(relative) {
  return sha256Bytes(await readFile(path.join(root, ...relative.split('/'))))
}

function changedFiles(paths = []) {
  const args = ['diff', '--name-only', `${baseline}..HEAD`]
  if (paths.length) args.push('--', ...paths)
  return git(args).split(/\r?\n/).filter(Boolean).map(item => item.replaceAll('\\', '/'))
}

function fail(code, detail = '') {
  errors.push(detail ? `${code}:${detail}` : code)
}

async function walk(relative) {
  const directory = path.join(root, ...relative.split('/'))
  const entries = await readdir(directory, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const child = `${relative}/${entry.name}`
    if (entry.isDirectory()) files.push(...await walk(child))
    else files.push(child)
  }
  return files.sort()
}

function assertNoCommittedDiff(label, paths) {
  const changed = changedFiles(paths)
  if (changed.length) fail(`${label}_DIFF`, changed.join(','))
}

async function verifyApprovedRuntimeScope() {
  const functional = changedFiles(['functions/src', 'functions/package.json', 'package.json'])
  for (const file of functional) {
    if (!approvedRuntimeFiles.has(file)) fail('UNAUTHORIZED_FUNCTIONAL_DIFF', file)
  }

  const writePathFiles = await walk('functions/src/writePath')
  const expected = [...approvedRuntimeFiles].filter(file => file.startsWith('functions/src/writePath/')).sort()
  if (writePathFiles.join('|') !== expected.join('|')) fail('WRITE_PATH_MODULE_SCOPE_INVALID', writePathFiles.join(','))

  for (const [relative, pin] of Object.entries(implementationPins)) {
    if (await sha256File(relative) !== pin) fail('STEP2F_IMPLEMENTATION_BEHAVIOR_DRIFT', relative)
    const committed = git(['show', `${implementationHead}:${relative}`])
    const current = await readFile(path.join(root, ...relative.split('/')), 'utf8')
    if (committed.replaceAll('\r\n', '\n').trimEnd() !== current.replaceAll('\r\n', '\n').trimEnd()) {
      fail('STEP2F_IMPLEMENTATION_HEAD_MISMATCH', relative)
    }
  }

  for (const [relative, pin] of Object.entries(orderingCorrectionPins)) {
    if (await sha256File(relative) !== pin) fail('STEP2F_ORDERING_CORRECTION_DRIFT', relative)
    const committed = git(['show', `${orderingCorrectionHead}:${relative}`])
    const current = await readFile(path.join(root, ...relative.split('/')), 'utf8')
    if (committed.replaceAll('\r\n', '\n').trimEnd() !== current.replaceAll('\r\n', '\n').trimEnd()) {
      fail('STEP2F_ORDERING_CORRECTION_HEAD_MISMATCH', relative)
    }
  }

  const correctionFunctional = git([
    'diff', '--name-only', `${orderingCorrectionBaseline}..${orderingCorrectionHead}`, '--', 'functions/src',
  ]).split(/\r?\n/).filter(Boolean).map(item => item.replaceAll('\\', '/')).sort()
  if (correctionFunctional.join('|') !== Object.keys(orderingCorrectionPins).sort().join('|')) {
    fail('STEP2F_ORDERING_CORRECTION_SCOPE_INVALID', correctionFunctional.join(','))
  }

  const correctedRoute = await readFile(path.join(root, 'functions/src/routes/me.ts'), 'utf8')
  const validationIndex = correctedRoute.indexOf('const answers = normalizeDailyAnswers')
  const transactionIndex = correctedRoute.indexOf('await db().runTransaction')
  const postTransactionCandidateIndex = correctedRoute.indexOf(
    'if (!await runCanonicalAfterLegacySuccess()) return;',
    transactionIndex,
  )
  if (!(validationIndex >= 0 && transactionIndex > validationIndex && postTransactionCandidateIndex > transactionIndex)) {
    fail('STEP2F_ORDERING_INVARIANT_MISSING')
  }
  const existingSuccessBlock = correctedRoute.slice(
    correctedRoute.indexOf('if (existingBeforeRateLimit.exists)'),
    validationIndex,
  )
  if (!existingSuccessBlock.includes('assertExistingCheckinValid(existing)') ||
      !existingSuccessBlock.includes('runCanonicalAfterLegacySuccess()') ||
      existingSuccessBlock.indexOf('assertExistingCheckinValid(existing)') > existingSuccessBlock.indexOf('runCanonicalAfterLegacySuccess()')) {
    fail('STEP2F_EXISTING_LEGACY_SUCCESS_ORDER_INVALID')
  }
  if ((correctedRoute.match(/coordinateEmulatorCanonicalWrite\(/g) ?? []).length !== 1) {
    fail('STEP2F_CANONICAL_COORDINATOR_INVOCATION_COUNT_INVALID')
  }

  const review = JSON.parse(await readFile(path.join(root, 'shared/write-path-implementation-review/write-path-implementation-review.v0.1.json'), 'utf8'))
  const matrix = review.implementationFileMatrix
  if (!matrix.some(row => row.filePath === 'functions/src/routes/me.ts' && row.symbol === 'POST /me/daily-check' && row.classification === 'ALLOW_IMPLEMENTATION_CANDIDATE')) fail('AWPIR_ROUTE_MATRIX_EVIDENCE_MISSING')
  const candidate = review.implementationAllowlistCandidate
  const expectedNewRuntime = expected.filter(file => !file.includes('/__tests__/'))
  if (!candidate.allowedFiles.includes('functions/src/routes/me.ts') || expectedNewRuntime.some(file => !candidate.allowedNewFiles.includes(file))) fail('AWPIR_ALLOWLIST_EVIDENCE_MISSING')

  const routeDiff = git(['diff', '--unified=0', baseline, implementationHead, '--', 'functions/src/routes/me.ts'])
  for (const required of [
    "buildVerifiedCanonicalAuthority",
    "coordinateEmulatorCanonicalWrite",
    "CanonicalWriteError",
    "rawSubmission: req.body.canonicalSubmission",
  ]) if (!routeDiff.includes(required)) fail('ROUTE_APPROVED_SYMBOL_MISSING', required)
  if (routeDiff.split(/\r?\n/).some(line => line.startsWith('-') && !line.startsWith('---'))) fail('ROUTE_EXISTING_LINE_REMOVED')
}

async function verifyPackageScope() {
  const baselinePackage = JSON.parse(git(['show', `${baseline}:package.json`]))
  const currentPackage = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'))
  const allowedScripts = new Set([
    'test',
    'test:watch',
    'emulator-write:test-unit',
    'emulator-write:test',
    'emulator-write:check-scope',
    'preprod-review:inventory',
    'preprod-review:validate',
    'preprod-review:report',
    'preprod-review:check-drift',
    'preprod-impl-review:inventory',
    'preprod-impl-review:validate',
    'preprod-impl-review:report',
    'preprod-impl-review:check-drift',
  ])
  const baselineRest = structuredClone(baselinePackage)
  const currentRest = structuredClone(currentPackage)
  for (const name of allowedScripts) {
    delete baselineRest.scripts[name]
    delete currentRest.scripts[name]
  }
  if (JSON.stringify(baselineRest) !== JSON.stringify(currentRest)) fail('PACKAGE_CHANGE_OUTSIDE_APPROVED_SCRIPTS')
  if (currentPackage.scripts['emulator-write:check-scope'] !== 'node scripts/emulator-canonical-write-scope-check.mjs') fail('SCOPE_SCRIPT_COMMAND_INVALID')
  if (git(['diff', '--name-only', `${baseline}..HEAD`, '--', 'functions/package.json'])) fail('FUNCTIONS_PACKAGE_DIFF')
}

async function verifySafetyGates() {
  const featureGates = await readFile(path.join(root, 'functions/src/writePath/featureGates.ts'), 'utf8')
  for (const gate of ['dualWriteEnabled', 'canonicalReadEnabled', 'productionCanonicalWriteEnabled']) {
    if (!new RegExp(`${gate}:\\s*false`).test(featureGates)) fail('FEATURE_GATE_NOT_FALSE', gate)
  }
  if (!featureGates.includes("canonicalWriteEnabled: enabled(env.ACTOROLOGY_CANONICAL_WRITE_ENABLED)")) fail('CANONICAL_GATE_NOT_EXPLICIT_DEFAULT_OFF')
  if (!featureGates.includes("/^demo-[A-Za-z0-9_-]+$/.test(projectId)")) fail('DEMO_PROJECT_GUARD_MISSING')

  const manifest = JSON.parse(await readFile(path.join(root, 'docs/actorlogy/spec-manifest.json'), 'utf8'))
  const allowlistHash = sha256Bytes(JSON.stringify(manifest.implementation_allowlist))
  if (allowlistHash !== 'dc701c7276711c039313bff23ca948ac0230186c312d72e8927a913421aa92c5') fail('PRODUCTION_IMPLEMENTATION_ALLOWLIST_DRIFT')

  for (const approval of [
    'docs/actorlogy/HUMAN-APPROVAL-014_v1.0.0_Step-2F-Emulator-Only-Canonical-Write.md',
    'docs/actorlogy/HUMAN-APPROVAL-015_v1.0.0_Step-2F-Acceptance-Gate-Correction.md',
    'docs/actorlogy/HUMAN-APPROVAL-017_v1.0.0_Step-2F-Endpoint-Ordering-Correction.md',
  ]) {
    const text = await readFile(path.join(root, ...approval.split('/')), 'utf8')
    for (const notice of [
      'PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE',
      'MIGRATION AUTHORIZATION = NOT ACTIVE',
      'CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE',
    ]) if (!text.includes(notice)) fail('AUTHORITY_NOTICE_MISSING', `${approval}#${notice}`)
    if (!/backfill/i.test(text)) fail('BACKFILL_PROHIBITION_MISSING', approval)
  }
}

async function main() {
  git(['rev-parse', '--verify', baseline])
  git(['rev-parse', '--verify', implementationHead])
  git(['rev-parse', '--verify', orderingCorrectionBaseline])
  git(['rev-parse', '--verify', orderingCorrectionHead])

  await verifyApprovedRuntimeScope()
  await verifyPackageScope()
  await verifySafetyGates()

  assertNoCommittedDiff('ACTOR_STAFF_UI', ['src/routes', 'src/components', 'src/services', 'src/api', 'src/stores', 'src/firebase', 'src/contracts', 'src/questionnaires', 'src/measurement', 'src/utils'])
  assertNoCommittedDiff('RULES', ['firestore.rules', 'storage.rules'])
  assertNoCommittedDiff('FIREBASE_CONFIG', ['firebase.json', '.firebaserc'])
  assertNoCommittedDiff('FROZEN_SOURCE', frozenPaths)
  assertNoCommittedDiff('PUBLIC_FUNCTIONS_BOUNDARY', ['functions/src/index.ts'])

  if (errors.length) {
    errors.forEach(error => console.error(`FAIL: ${error}`))
    process.exitCode = 1
    return
  }

  console.log(`Step 2F approved scope PASS (baseline ${baseline}; ordering correction ${orderingCorrectionBaseline}..${orderingCorrectionHead})`)
  console.log(`Approved runtime diff: ${[...approvedRuntimeFiles].sort().join(', ')}`)
  console.log('Unauthorized runtime diff: 0')
  console.log('Actor UI diff: 0; Staff UI diff: 0; Rules diff: 0; Firebase config diff: 0')
  console.log('AMR/ACRDC/AQD/ARRA/Shadow/AWMD/AWPIR authoritative source diff: 0')
  console.log('Production implementation_allowlist diff: 0')
  console.log('Feature default OFF; production canonical write false; migration/backfill authority false')
  console.log('Scope is the committed branch diff plus pinned approved runtime working-tree bytes; unrelated pre-existing dirty files are not attributed to Step 2F.')
}

await main()
