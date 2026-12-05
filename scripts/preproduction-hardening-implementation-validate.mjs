import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const baseline = '34fd3ef5a7a2d40459aa54bb3c91278311bfd8ca'
const errors = []
const fail = (code, detail = '') => errors.push(detail ? `${code}:${detail}` : code)
const git = args => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
const read = relative => readFile(path.join(root, ...relative.split('/')), 'utf8')
const sha = value => createHash('sha256').update(value).digest('hex')

const allowedFunctional = new Set([
  'functions/src/middleware.ts',
  'functions/src/routes/me.ts',
  'functions/src/writePath/featureGates.ts',
  'functions/src/writePath/auditEvent.ts',
  'functions/src/writePath/types.ts',
  'functions/src/writePath/preproductionHardeningGate.ts',
  'functions/src/writePath/__tests__/preproductionHardening.emulator.test.ts',
  'tests/preproduction-hardening/firestore-canonical-deny.rules.test.ts',
  'playwright.preprod.config.ts',
  'tests/e2e/preproduction-hardening.spec.ts',
  'package.json',
  'package-lock.json',
])
const changed = git(['diff', '--name-only', baseline, '--', 'functions/src', 'src', 'tests', 'package.json', 'package-lock.json', 'playwright.preprod.config.ts'])
  .split(/\r?\n/).filter(Boolean).map(item => item.replaceAll('\\', '/'))
const untracked = git(['ls-files', '--others', '--exclude-standard', '--', 'functions/src', 'src', 'tests', 'playwright.preprod.config.ts'])
  .split(/\r?\n/).filter(Boolean).map(item => item.replaceAll('\\', '/'))
for (const relative of new Set([...changed, ...untracked])) if (!allowedFunctional.has(relative)) fail('FUNCTIONAL_DIFF_OUTSIDE_APHIR', relative)

const frozenPins = {
  'functions/src/writePath/canonicalWriteCoordinator.ts': 'f49e8b3457d0e7c7d23c93bb171b85ee3c430f4f071319a8e58d56ed3ae92373',
  'functions/src/writePath/serverAuthorityGate.ts': '6fa93805a6c8c436421924b5555beff9aea4c8ce22c1399e9e91bdef5e970d0b',
  'functions/src/writePath/canonicalValidator.ts': 'dc152dd5aa934592c578766a58175559a066522f3c150e58d364d5eb26250f8b',
  'functions/src/writePath/canonicalIdempotency.ts': 'd307b0f73cda87ab752402f25ff334b53dbb93a7d7516317279f3ac23608637b',
  'functions/src/writePath/reconciliation.ts': '627d54d8339c537afba329f92224141a4cb6691beafd08842800a249fef7bfe3',
  'functions/src/index.ts': '01e46c69fd0cbc8657f92c5cc88a99ecbda7dc1083a81fa70ca068fda7114be6',
  'src/firebase/config.ts': '3bf8708f4c6f9bee9a092534f6840a9e82fdd013bb5b6d051eae07160a871631',
  'src/api/apiClient.ts': 'bc07ae5ae62d9c91303702ddff5665542c4d7cf4994447a4f56c8ecc4a75b570',
  'shared/measurement-registry/master-registry.json': 'e6746dc3530a8d13574f1b5a98c893de08618cf3577d077b774e55a79501cbfa',
  'shared/runtime-data-contract/canonical-runtime-data-contract.v0.1.schema.json': '89d265207b695bc042feab43fc60bdac43ce855d7ff1dd94a2dae742e969d581',
  'shared/questionnaire-definition/questionnaire-definition.v0.1.json': '7836cfd27c6a6674acb18dc19e98b44d15b2f31ee196e020c9a78c6717751193',
  'shared/runtime-read-adapter/runtime-read-adapter.v0.1.json': '585e750eb0182f9950770bc8bdf57c9e0615430bbc0a0afd9a6be9b0e4abbdd8',
  'shared/shadow-compatibility/shadow-compatibility.v0.1.json': 'b1cb77ad91a09a08592a53c6e71bcf91eb1729fc6b095c212e4deeff8dc0684a',
  'shared/write-migration-design/write-migration-design.v0.1.json': 'bdcf4b3b1423446674754c3639031a19496265315f14f457bf2f374fe9601b9c',
  'shared/write-path-implementation-review/write-path-implementation-review.v0.1.json': 'ecf6db4842cf212719008f6bfa8a53d325e9df91657f4358e74ab5d757917296',
  'shared/preproduction-hardening-review/preproduction-hardening-review.v0.1.json': 'e4297e61e14c495206ce871a24ba2a98ead1ee2a25485f7a1403effe8e3dbd15',
  'shared/preproduction-hardening-implementation-review/preproduction-hardening-implementation-review.v0.1.json': 'fb04c7cf7121991516ef24599b3677847b989e3946944022cf208fd8592451bd',
  'firestore.rules': '5e25e32fc7e630b5dee9cd3fa341eb6e11b8391dce43e20b05256c31eb900f79',
  'storage.rules': '6b50529bde3379059807d91b7ec7751f75d07107c868233f4befb8e0624a5eba',
  'firebase.json': 'f7fbe8a45707205ac10b9d1c42c908c8dac79ada57c2f36715a3ff9edac32db6',
  '.firebaserc': '90e68bd9bf5bfb36edfe15ac97bda9dcd8d5ebdf337a15249fcbd8aaac5fcb1e',
}
for (const [relative, pin] of Object.entries(frozenPins)) if (sha(await read(relative)) !== pin) fail('FROZEN_SOURCE_DRIFT', relative)

const gate = await read('functions/src/writePath/preproductionHardeningGate.ts')
for (const required of [
  'productionProjectConfigured: false', 'productionPilotEligible: false', 'productionCanonicalWriteEligible: false',
  'APP_CHECK_CONFIG_MISSING', 'APP_CHECK_CONFIG_MALFORMED', 'UNKNOWN_ENVIRONMENT', 'PROJECT_ID_MISMATCH',
]) if (!gate.includes(required)) fail('HARDENING_GATE_REQUIREMENT_MISSING', required)
const middleware = await read('functions/src/middleware.ts')
for (const required of ['ACTOROLOGY_APP_CHECK_EMULATOR_BYPASS', 'ACTOROLOGY_PREPRODUCTION_TEST_MODE', 'FIRESTORE_EMULATOR_HOST', 'EMULATOR_BYPASS']) {
  if (!middleware.includes(required)) fail('APP_CHECK_BOUNDARY_MISSING', required)
}
const feature = await read('functions/src/writePath/featureGates.ts')
for (const literal of ['dualWriteEnabled: false', 'canonicalReadEnabled: false', 'productionCanonicalWriteEnabled: false']) {
  if (!feature.includes(literal)) fail('FEATURE_DEFAULT_CHANGED', literal)
}
const packageJson = JSON.parse(await read('package.json'))
for (const name of ['preprod-hardening:validate','preprod-hardening:test-functions','preprod-hardening:test-rules','preprod-hardening:test-browser','preprod-hardening:test-step2f','preprod-hardening:report','preprod-hardening:check-drift']) {
  if (typeof packageJson.scripts?.[name] !== 'string') fail('PACKAGE_SCRIPT_MISSING', name)
}
if (!packageJson.devDependencies?.['@firebase/rules-unit-testing']) fail('RULES_TEST_DEPENDENCY_MISSING')

const docNames = [
  'HARDENING_IMPLEMENTATION_OVERVIEW.md','APP_CHECK_HARDENING_IMPLEMENTATION.md','FEATURE_GATE_HARDENING_IMPLEMENTATION.md',
  'ENVIRONMENT_PROJECT_GUARD_IMPLEMENTATION.md','PRODUCTION_PROJECT_UNRESOLVED_GATE.md','OBSERVABILITY_HARDENING.md',
  'ROLLBACK_RECONCILIATION_BOUNDARY.md','RULES_DEFAULT_DENY_EVIDENCE.md','FUNCTIONS_EMULATOR_RESULTS.md',
  'RULES_EMULATOR_RESULTS.md','BROWSER_E2E_RESULTS.md','STEP2F_REGRESSION_RESULTS.md','THREAT_CONTROL_IMPLEMENTATION_EVIDENCE.md','STEP-2I-LIMITATIONS.md',
]
const docsDir = path.join(root, 'docs', 'actorlogy', 'preproduction-hardening-implementation')
const foundDocs = (await readdir(docsDir).catch(() => [])).sort()
if (foundDocs.join('|') !== [...docNames].sort().join('|')) fail('OFFICIAL_DOC_SET_INVALID', foundDocs.join(','))
for (const name of docNames) {
  const body = await read(`docs/actorlogy/preproduction-hardening-implementation/${name}`).catch(() => '')
  for (const marker of ['LOCAL/PREPRODUCTION HARDENING ONLY','PRODUCTION WRITE NOT AUTHORIZED','DIRECT READ NOT AUTHORIZED','RULES CHANGE NOT AUTHORIZED','DEPLOYMENT NOT AUTHORIZED']) {
    if (!body.includes(marker)) fail('DOC_BOUNDARY_MISSING', `${name}:${marker}`)
  }
}

const manifest = JSON.parse(await read('docs/actorlogy/spec-manifest.json'))
const baselineManifest = JSON.parse(git(['show', `${baseline}:docs/actorlogy/spec-manifest.json`]))
if (JSON.stringify(manifest.implementation_allowlist) !== JSON.stringify(baselineManifest.implementation_allowlist)) fail('PRODUCTION_IMPLEMENTATION_ALLOWLIST_DIFF')
const ids = manifest.document_registry.map(entry => entry.document_id)
const paths = manifest.document_registry.map(entry => entry.path)
if (new Set(ids).size !== ids.length) fail('MANIFEST_DUPLICATE_ID')
if (new Set(paths).size !== paths.length) fail('MANIFEST_DUPLICATE_PATH')
for (const entry of manifest.document_registry) {
  if (path.isAbsolute(entry.path)) fail('MANIFEST_ABSOLUTE_PATH', entry.path)
  const bytes = await read(entry.path).catch(() => null)
  if (bytes === null) fail('MANIFEST_MISSING_FILE', entry.path)
  else if (sha(bytes) !== entry.sha256) fail('MANIFEST_HASH_MISMATCH', entry.document_id)
}

if (errors.length) {
  for (const error of errors) console.error(`FAIL: ${error}`)
  process.exit(1)
}
console.log(`Step 2I validation PASS (${Object.keys(frozenPins).length} frozen pins, ${allowedFunctional.size} exact functional paths, ${docNames.length} official docs)`)
console.log('Production project unresolved; Production/Pilot/Migration/Canonical Primary/Deployment authority false')
