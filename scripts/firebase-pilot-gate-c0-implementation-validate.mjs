import { readFile } from 'node:fs/promises'
import { approvalPath, branch, candidateChangedPaths, git, loadImplementation, newRegistryPaths, parent, readJson, relativePath, runtimePath, sha256File, testPaths } from './firebase-pilot-gate-c0-implementation-lib.mjs'

const implementation = await loadImplementation()
const errors = []
const check = (condition, code) => { if (!condition) errors.push(code) }

check(implementation.implementationId === 'GATE-C0-ENTERPRISE-PROVIDER-IMPLEMENTATION-001' && implementation.authority === 'HUMAN-APPROVAL-040', 'IDENTITY')
check(implementation.parentFrozenReview.commit === parent && implementation.branch === branch && implementation.status === 'PASS', 'PARENT_BRANCH_STATUS')
check(Object.values(implementation.authorization).every(value => value === false), 'EXTERNAL_AUTHORITY')
check(implementation.providerMatrix.length === 5 && implementation.providerMatrix.every(item => item.result === 'PASS'), 'PROVIDER_MATRIX')
check(implementation.tests.focused.passed === 9 && implementation.tests.full.passed === 338 && implementation.tests.full.skipped === 40, 'TEST_RESULTS')
check(implementation.validationCommands.every(item => item.result === 'PASS'), 'VALIDATION_RESULTS')
check(Object.values(implementation.protectedDiff).every(value => value === 0), 'PROTECTED_DIFF_ARTIFACT')
check(implementation.finalGate.blockers.length === 0 && implementation.finalGate.result === 'GATE C0 APP CHECK ENTERPRISE PROVIDER IMPLEMENTATION PASS', 'FINAL_GATE')

const approval = await readFile(relativePath(...approvalPath.split('/')), 'utf8')
const config = await readFile(relativePath(...runtimePath.split('/')), 'utf8')
const apiClient = await readFile(relativePath('src/api/apiClient.ts'), 'utf8')
const middleware = await readFile(relativePath('functions/src/middleware.ts'), 'utf8')
const pilotGate = await readFile(relativePath('functions/src/pilotReadiness/pilotGate.ts'), 'utf8')
const offlineQueue = await readFile(relativePath('src/stores/useOfflineQueueStore.ts'), 'utf8')
const pilotEnv = await readFile(relativePath('.env.pilot'), 'utf8')
check(approval.includes('HUMAN-APPROVAL-040') && approval.includes(parent) && approval.includes('Status: ACTIVE'), 'APPROVAL')
check(config.includes('ReCaptchaEnterpriseProvider') && config.includes('ReCaptchaV3Provider'), 'PROVIDERS')
check(config.includes("import.meta.env.MODE === 'pilot'") && config.includes('new ReCaptchaEnterpriseProvider(appCheckSiteKey)') && config.includes('new ReCaptchaV3Provider(appCheckSiteKey)'), 'SELECTION')
check(config.includes("typeof window !== 'undefined' && appCheckSiteKey && !useEmulator") && config.includes('isTokenAutoRefreshEnabled: true'), 'INITIALIZATION_BOUNDARY')
check(config.includes('getToken(appCheck, false)') && config.includes('getLimitedUseToken(appCheck)'), 'TOKEN_HELPERS')
check(config.includes('appCheckDebugToken && !import.meta.env.PROD'), 'DEBUG_BOUNDARY')
check((config.match(/import\.meta\.env\.MODE/g) ?? []).length === 1, 'MODE_SCOPE')
check(!/ReCaptchaEnterpriseProvider\s*\(\s*['"]/.test(config) && !/AIza[0-9A-Za-z_-]{20,}/.test(config), 'HARDCODED_KEY')
check(apiClient.includes("headers['X-Firebase-AppCheck']") && apiClient.includes("import.meta.env.MODE === 'test'") && apiClient.includes('await getLimitedUseAppCheckToken()'), 'API_CLIENT_REPLAY')
check(middleware.includes('verifyToken(appCheckToken, { consume: true })') && middleware.includes('alreadyConsumed === true') && middleware.includes('APP_CHECK_CONSUMPTION_PERMISSION_DENIED') && middleware.includes('APP_CHECK_SERVICE_UNAVAILABLE'), 'BACKEND_REPLAY')
check(pilotGate.includes('pilotReplayProtectionEnabled: false') && pilotGate.includes('appCheckEnforcementReady: false'), 'ENFORCEMENT_DEFAULT_OFF')
check(offlineQueue.includes('OFFLINE_QUEUE_TOKEN_PERSISTENCE_BLOCKED'), 'TOKEN_PERSISTENCE')
check(/^VITE_FIREBASE_APP_CHECK_SITE_KEY=$/m.test(pilotEnv), 'PILOT_SITE_KEY_NOT_EMPTY')
for (const [itemPath, hash] of Object.entries(implementation.sourcePins)) check(await sha256File(itemPath) === hash, `SOURCE_PIN:${itemPath}`)

const changed = await candidateChangedPaths()
const prohibited = changed.filter(itemPath => /^(?:functions\/src\/|firestore\.rules$|storage\.rules$|firebase\.json$|\.firebaserc$|package(?:-lock)?\.json$|functions\/package(?:-lock)?\.json$|\.env(?:\.|$)|shared\/|docs\/actorlogy\/firebase-pilot-gate-b-acceptance\/|artifacts\/firebase-pilot-gate-b-acceptance\/)/.test(itemPath))
check(prohibited.length === 0, `PROHIBITED_DIFF:${prohibited.join(',')}`)
check(changed.filter(itemPath => itemPath.startsWith('src/') && itemPath !== runtimePath && !testPaths.includes(itemPath)).length === 0, 'UNAUTHORIZED_SRC_DIFF')

const manifest = await readJson('docs/actorlogy/spec-manifest.json')
const parentManifest = JSON.parse(await git(['show', `${parent}:docs/actorlogy/spec-manifest.json`]))
check(JSON.stringify(manifest.implementation_allowlist) === JSON.stringify(parentManifest.implementation_allowlist), 'IMPLEMENTATION_ALLOWLIST_CHANGED')
const paths = manifest.document_registry.map(item => item.path)
const ids = manifest.document_registry.map(item => item.document_id)
check(new Set(paths).size === paths.length && new Set(ids).size === ids.length, 'MANIFEST_DUPLICATE')
check(newRegistryPaths().every(itemPath => paths.includes(itemPath)), `MANIFEST_COVERAGE:${newRegistryPaths().filter(itemPath => !paths.includes(itemPath)).join(',')}`)
const c0Entries = manifest.document_registry.filter(item => newRegistryPaths().includes(item.path))
check(c0Entries.filter(item => item.implementation_authority).map(item => item.path).sort().join('|') === [runtimePath, ...testPaths].sort().join('|'), 'IMPLEMENTATION_AUTHORITY_SCOPE')
check(c0Entries.every(item => item.real_data_authorized === false), 'REAL_DATA_AUTHORITY')
for (const entry of manifest.document_registry) {
  try { check(entry.sha256 === await sha256File(entry.path), `MANIFEST_INTEGRITY:${entry.path}`) } catch { errors.push(`MANIFEST_MISSING:${entry.path}`) }
}

const override = await readFile(relativePath('AGENTS.override.md'), 'utf8')
const handoff = await readFile(relativePath('docs/actorlogy/CODEX_HANDOFF.md'), 'utf8')
check(override.includes('ACTORLOGY_GATE_C0_ENTERPRISE_PROVIDER_IMPLEMENTATION_OVERRIDE'), 'OVERRIDE_MARKER')
check(handoff.includes('ACTORLOGY_GATE_C0_ENTERPRISE_PROVIDER_IMPLEMENTATION_HANDOFF'), 'HANDOFF_MARKER')

if (errors.length) {
  errors.forEach(error => console.error(`FAIL: ${error}`))
  console.error(`Gate C0 implementation validator FAIL (${errors.length} failures)`)
  process.exitCode = 1
} else {
  console.log('Gate C0 implementation validator PASS')
  console.log('Provider matrix/token/replay/security/protected diff/Manifest integrity PASS')
  console.log(implementation.finalGate.result)
  console.log(implementation.finalGate.acceptance)
  console.log(implementation.finalGate.eligibility)
}
