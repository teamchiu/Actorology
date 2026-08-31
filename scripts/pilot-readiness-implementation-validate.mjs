import { access, readFile } from 'node:fs/promises'
import {
  allowedStep2LPaths,
  artifactDirectory,
  baseline,
  expectedSecurityEvents,
  frozenPaths,
  git,
  normalizePaths,
  readJson,
  readText,
  relativePath,
  requiredDocs,
  sha256,
  unrelatedDirtyPath,
} from './pilot-readiness-implementation-lib.mjs'

const failures = []
const assert = (condition, message) => { if (!condition) failures.push(message) }
const exists = async relative => access(relativePath(...relative.split('/'))).then(() => true, () => false)
const changed = relative => {
  try { return git(['diff', '--quiet', baseline, '--', relative]) === '__NEVER__' }
  catch { return true }
}

assert(git(['rev-parse', baseline]) === baseline, 'BASELINE_MISMATCH')
assert(git(['branch', '--show-current']) === 'feat/step2l-local-pilot-readiness-v0.1', 'BRANCH_MISMATCH')

const tracked = normalizePaths(git(['diff', '--name-only', baseline]))
const untracked = normalizePaths(git(['ls-files', '--others', '--exclude-standard']))
const scopePaths = [...new Set([...tracked, ...untracked])].filter(path => !unrelatedDirtyPath(path))
const outside = scopePaths.filter(path => !allowedStep2LPaths(path))
assert(outside.length === 0, `APRIR_SCOPE_VIOLATION:${outside.join(',')}`)

for (const relative of [...frozenPaths, 'firestore.rules', 'storage.rules', 'firebase.json', '.firebaserc']) {
  assert(!changed(relative), `FROZEN_DIFF:${relative}`)
}
for (const relative of ['src/routes', 'src/components']) assert(!changed(relative), `UI_OR_DIRECT_READ_DIFF:${relative}`)
for (const relative of ['package-lock.json', 'functions/package.json', 'functions/package-lock.json']) {
  assert(!changed(relative), `DEPENDENCY_OR_LOCK_DIFF:${relative}`)
}

const currentPackage = await readJson('package.json')
const baselinePackage = JSON.parse(git(['show', `${baseline}:package.json`]))
assert(JSON.stringify(currentPackage.dependencies) === JSON.stringify(baselinePackage.dependencies), 'ROOT_DEPENDENCIES_CHANGED')
assert(JSON.stringify(currentPackage.devDependencies) === JSON.stringify(baselinePackage.devDependencies), 'ROOT_DEV_DEPENDENCIES_CHANGED')

const aprir = await readJson('shared/pilot-readiness-implementation-review/pilot-readiness-implementation-review.v0.1.json')
assert(aprir.boundaries.actorSelfCanonicalDirectRead === 'OFF', 'DIRECT_READ_NOT_OFF')
assert(aprir.boundaries.bodyAnswered === 'BLOCKED', 'BODY_NOT_BLOCKED')
assert(aprir.boundaries.support === 'DEFERRED', 'SUPPORT_NOT_DEFERRED')

const gate = await readText('functions/src/pilotReadiness/pilotGate.ts')
assert(gate.includes("requested !== 'true'"), 'REPLAY_DEFAULT_OFF_MISSING')
assert(gate.includes('pilotProjectConfigured: false as const'), 'PILOT_PROJECT_NOT_UNRESOLVED')
assert(gate.includes('hostedAppCheckE2EPassed: false as const'), 'HOSTED_E2E_NOT_FALSE')
assert(!/req\.|request\.|localStorage|cookie/i.test(gate), 'CLIENT_GATE_SPOOF_SURFACE_PRESENT')

const middleware = await readText('functions/src/middleware.ts')
assert(middleware.includes('verifyToken(appCheckToken, { consume: true })') || middleware.includes("verifyToken(appCheckToken, { consume: true }") || middleware.includes('verifyToken(appCheckToken, { consume: true });'), 'CONSUME_TRUE_MISSING')
assert(middleware.includes('APP_CHECK_REPLAY_REJECT'), 'REPLAY_REJECT_MISSING')
assert(middleware.includes('APP_CHECK_CONSUMPTION_PERMISSION_DENIED'), 'IAM_FAIL_CLOSED_MISSING')

const retention = await readText('functions/src/pilotReadiness/retentionPolicy.ts')
assert(retention.includes('RETENTION_EXECUTION_ENABLED = false'), 'RETENTION_EXECUTION_NOT_OFF')
assert(retention.includes('setUTCDate(deadline.getUTCDate() + 90)'), 'RETENTION_90_UTC_MISSING')
const alerts = await readText('functions/src/pilotReadiness/securityEvent.ts')
for (const event of expectedSecurityEvents) assert(alerts.includes(`'${event}'`), `ALERT_EVENT_MISSING:${event}`)
assert((alerts.match(/^  '[A-Z_]+',$/gm) || []).length === 8, 'ALERT_EVENT_COUNT_NOT_8')
assert(alerts.includes("externalDelivery: 'NONE_LOCAL_ONLY'"), 'EXTERNAL_ALERT_DELIVERY_PRESENT')

const hosted = await readText('tests/e2e/support/pilotSyntheticFixture.ts')
for (let index = 1; index <= 6; index += 1) assert(hosted.includes(`HOSTED-0${index}`), `HOSTED_CASE_MISSING:${index}`)
assert(hosted.includes('NOT_RUN_EXTERNAL_AUTHORIZATION_REQUIRED'), 'HOSTED_STATUS_INVALID')

const evidence = await readJson(`${artifactDirectory}/local-implementation-evidence.json`)
assert(evidence.externalFirebaseAccessCount === 0, 'EXTERNAL_FIREBASE_ACCESS_NOT_ZERO')
assert(evidence.iamChangeCount === 0, 'IAM_CHANGE_NOT_ZERO')
assert(evidence.dependencyVersionChangeCount === 0, 'DEPENDENCY_CHANGE_NOT_ZERO')
assert(evidence.actualDeletionCount === 0, 'ACTUAL_DELETION_NOT_ZERO')
assert(evidence.hostedAppCheckE2E === 'NOT_RUN_EXTERNAL_AUTHORIZATION_REQUIRED', 'HOSTED_E2E_RESULT_INVALID')

for (const name of requiredDocs) assert(await exists(`docs/actorlogy/pilot-readiness-implementation/${name}`), `DOC_MISSING:${name}`)

const manifest = await readJson('docs/actorlogy/spec-manifest.json')
const registry = manifest.document_registry
const paths = registry.map(item => item.path)
const ids = registry.map(item => item.document_id)
assert(new Set(paths).size === paths.length, 'MANIFEST_DUPLICATE_PATH')
assert(new Set(ids).size === ids.length, 'MANIFEST_DUPLICATE_ID')
assert(paths.every(path => !/^(?:[A-Za-z]:[\\/]|\/)/.test(path)), 'MANIFEST_ABSOLUTE_PATH')
for (const item of registry) {
  if (!await exists(item.path)) failures.push(`MANIFEST_MISSING:${item.path}`)
  else if (sha256(await readFile(relativePath(...item.path.split('/')))) !== item.sha256) failures.push(`MANIFEST_SHA_MISMATCH:${item.path}`)
}
const baselineManifest = JSON.parse(git(['show', `${baseline}:docs/actorlogy/spec-manifest.json`]))
assert(JSON.stringify(manifest.implementation_allowlist) === JSON.stringify(baselineManifest.implementation_allowlist), 'PRODUCTION_ALLOWLIST_CHANGED')

if (failures.length) {
  console.error(`Step 2L validation FAIL (${failures.length})`)
  for (const failure of failures) console.error(`- ${failure}`)
  process.exit(1)
}
console.log(`Step 2L exact-scope validation PASS (${scopePaths.length} scoped paths; 8 alerts; 6 hosted cases)`)
console.log('Rules/Firebase config/frozen sources/dependency versions unchanged; direct reads absent')
console.log('External Firebase access 0; IAM changes 0; actual deletion 0; replay and retention default OFF')
