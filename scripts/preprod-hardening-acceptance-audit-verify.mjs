import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const baseline = '34fd3ef5a7a2d40459aa54bb3c91278311bfd8ca'
const implementation = 'defee8895f7f0d65589a1acec0e2587b3d57fa94'
const artifactDir = path.join(root, 'artifacts', 'preproduction-hardening-acceptance-audit')
const artifactPath = path.join(artifactDir, 'static-isolation-audit.json')
const git = args => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
const normalize = value => value.split(/\r?\n/).filter(Boolean).map(item => item.replaceAll('\\', '/')).sort()
const sha = value => createHash('sha256').update(value).digest('hex')
const checks = []
const check = (id, passed, detail) => checks.push({ id, status: passed ? 'PASS' : 'FAIL', detail })

check('IMPLEMENTATION_HEAD_EXISTS', git(['rev-parse', implementation]) === implementation, implementation)
check('BASELINE_EXISTS', git(['rev-parse', baseline]) === baseline, baseline)

const expectedFunctional = [
  'functions/src/middleware.ts',
  'functions/src/routes/me.ts',
  'functions/src/writePath/__tests__/preproductionHardening.emulator.test.ts',
  'functions/src/writePath/auditEvent.ts',
  'functions/src/writePath/featureGates.ts',
  'functions/src/writePath/preproductionHardeningGate.ts',
  'functions/src/writePath/types.ts',
  'package-lock.json',
  'package.json',
  'playwright.preprod.config.ts',
  'tests/e2e/preproduction-hardening.spec.ts',
  'tests/preproduction-hardening/firestore-canonical-deny.rules.test.ts',
].sort()
const implementationFunctional = normalize(git([
  'diff', '--name-only', `${baseline}..${implementation}`, '--',
  'functions/src', 'src', 'tests', 'package.json', 'package-lock.json', 'playwright.preprod.config.ts',
]))
check(
  'APHIR_EXACT_FUNCTIONAL_SCOPE',
  JSON.stringify(implementationFunctional) === JSON.stringify(expectedFunctional),
  implementationFunctional.join(','),
)

const auditFunctionalDiff = normalize(git([
  'diff', '--name-only', implementation, '--',
  'functions/src', 'src', 'tests', 'firestore.rules', 'storage.rules', 'firebase.json', '.firebaserc',
  'package.json', 'package-lock.json', 'playwright.preprod.config.ts',
]))
const auditFunctionalUntracked = normalize(git([
  'ls-files', '--others', '--exclude-standard', '--',
  'functions/src', 'src', 'tests', 'firestore.rules', 'storage.rules', 'firebase.json', '.firebaserc',
  'package.json', 'package-lock.json', 'playwright.preprod.config.ts',
]))
check('AUDIT_BRANCH_FUNCTIONAL_DIFF_ZERO', auditFunctionalDiff.length === 0 && auditFunctionalUntracked.length === 0,
  [...auditFunctionalDiff, ...auditFunctionalUntracked].join(',') || '0')

const frozenPaths = [
  'functions/src/writePath/canonicalWriteCoordinator.ts',
  'functions/src/writePath/serverAuthorityGate.ts',
  'functions/src/writePath/canonicalValidator.ts',
  'functions/src/writePath/canonicalIdempotency.ts',
  'functions/src/writePath/reconciliation.ts',
  'functions/src/index.ts',
  'src/firebase/config.ts',
  'src/api/apiClient.ts',
  'shared/measurement-registry/master-registry.json',
  'shared/runtime-data-contract/canonical-runtime-data-contract.v0.1.schema.json',
  'shared/questionnaire-definition/questionnaire-definition.v0.1.json',
  'shared/runtime-read-adapter/runtime-read-adapter.v0.1.json',
  'shared/shadow-compatibility/shadow-compatibility.v0.1.json',
  'shared/write-migration-design/write-migration-design.v0.1.json',
  'shared/write-path-implementation-review/write-path-implementation-review.v0.1.json',
  'shared/preproduction-hardening-review/preproduction-hardening-review.v0.1.json',
  'shared/preproduction-hardening-implementation-review/preproduction-hardening-implementation-review.v0.1.json',
  'firestore.rules', 'storage.rules', 'firebase.json', '.firebaserc',
]
const frozenPins = {}
for (const relative of frozenPaths) {
  const current = await readFile(path.join(root, ...relative.split('/')))
  const expected = execFileSync('git', ['show', `${implementation}:${relative}`], { cwd: root })
  frozenPins[relative] = sha(current)
  check(`FROZEN:${relative}`, current.equals(expected), frozenPins[relative])
}

const manifest = JSON.parse(await readFile(path.join(root, 'docs', 'actorlogy', 'spec-manifest.json'), 'utf8'))
const baselineManifest = JSON.parse(git(['show', `${baseline}:docs/actorlogy/spec-manifest.json`]))
check('PRODUCTION_IMPLEMENTATION_ALLOWLIST_UNCHANGED',
  JSON.stringify(manifest.implementation_allowlist) === JSON.stringify(baselineManifest.implementation_allowlist),
  'exact JSON equality')

const gate = await readFile(path.join(root, 'functions', 'src', 'writePath', 'preproductionHardeningGate.ts'), 'utf8')
const middleware = await readFile(path.join(root, 'functions', 'src', 'middleware.ts'), 'utf8')
const feature = await readFile(path.join(root, 'functions', 'src', 'writePath', 'featureGates.ts'), 'utf8')
const auditEvent = await readFile(path.join(root, 'functions', 'src', 'writePath', 'auditEvent.ts'), 'utf8')
const routes = await readFile(path.join(root, 'functions', 'src', 'routes', 'me.ts'), 'utf8')
const rules = await readFile(path.join(root, 'firestore.rules'), 'utf8')
const uiFiles = normalize(git(['ls-files', 'src'])).filter(relative => !relative.includes('/__tests__/'))
const uiText = (await Promise.all(uiFiles.map(relative => readFile(path.join(root, ...relative.split('/')), 'utf8')))).join('\n')

for (const literal of [
  'productionProjectConfigured: false', 'productionPilotEligible: false', 'productionCanonicalWriteEligible: false',
  'APP_CHECK_CONFIG_MISSING', 'APP_CHECK_CONFIG_MALFORMED', 'APP_CHECK_TOKEN_MISSING',
  'APP_CHECK_TOKEN_INVALID', 'APP_CHECK_VERIFICATION_ERROR', 'UNKNOWN_ENVIRONMENT', 'PROJECT_ID_MISMATCH',
]) check(`GATE_LITERAL:${literal}`, gate.includes(literal), literal)
for (const literal of ['dualWriteEnabled: false', 'canonicalReadEnabled: false', 'productionCanonicalWriteEnabled: false']) {
  check(`FEATURE_DEFAULT:${literal}`, feature.includes(literal), literal)
}
for (const literal of [
  'ACTOROLOGY_APP_CHECK_EMULATOR_BYPASS', 'ACTOROLOGY_PREPRODUCTION_TEST_MODE',
  'FIRESTORE_EMULATOR_HOST', 'FUNCTIONS_EMULATOR', '/^demo-',
]) check(`EMULATOR_BYPASS_BOUNDARY:${literal}`, middleware.includes(literal), literal)
check('PRODUCTION_BYPASS_FALLBACK_ZERO', !gate.includes('productionProjectConfigured: true') && !gate.includes('productionCanonicalWriteEligible: true'), 'no true state')
check('DIRECT_READ_ROUTE_ZERO', !routes.includes('emulator-canonical-read') && !routes.includes('canonical-read'), 'route tokens absent')
check('DIRECT_READ_RULE_ZERO', !rules.includes('__emulator_canonical_daily_checks') && !rules.includes('__emulator_canonical_idempotency'), 'canonical collections absent from Rules')
check('DIRECT_READ_UI_ZERO', !/__emulator_canonical|canonical[-_ ]?read/i.test(uiText), 'canonical direct-read tokens absent from UI')
check('PRIVACY_SAFE_AUDIT_FIELDS',
  ['appCheckOutcome', 'environmentGuardOutcome', 'projectGuardOutcome', 'featureGateOutcome', 'resultCode', 'failureCode'].every(field => auditEvent.includes(field)),
  'closed hardening metadata')
check('PRIVACY_UNSAFE_AUDIT_FIELDS_ZERO',
  !/\b(uid|email|phone|token|rawBody|rawRequest|rawAnswers|supportNote|bodyRegion)\b/i.test(auditEvent),
  'forbidden identity/payload fields absent')

const result = {
  evidenceId: 'STEP-2I-HARDENING-ACCEPTANCE-STATIC-ISOLATION',
  version: '1.0.0',
  date: '2026-08-19',
  baseline,
  implementation,
  status: checks.every(item => item.status === 'PASS') ? 'PASS' : 'FAIL',
  counts: { passed: checks.filter(item => item.status === 'PASS').length, failed: checks.filter(item => item.status === 'FAIL').length },
  implementationFunctional,
  frozenPins,
  checks,
}
await mkdir(artifactDir, { recursive: true })
await writeFile(artifactPath, `${JSON.stringify(result, null, 2)}\n`, 'utf8')
console.log(`Step 2I acceptance static audit ${result.status} (${result.counts.passed} PASS, ${result.counts.failed} FAIL)`)
if (result.status !== 'PASS') process.exit(1)
