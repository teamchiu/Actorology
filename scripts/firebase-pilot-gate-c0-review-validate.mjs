import { readFile } from 'node:fs/promises'
import { approvalPath, artifactPath, branch, docsDirectory, expectedDocs, git, loadReview, parent, readJson, registryPaths, relativePath, sha256File } from './firebase-pilot-gate-c0-review-lib.mjs'

const review = await loadReview()
const errors = []
const check = (condition, code) => { if (!condition) errors.push(code) }

check(review.reviewId === 'GATE-C0-ENTERPRISE-PROVIDER-REVIEW-001' && review.authority === 'HUMAN-APPROVAL-039', 'REVIEW_IDENTITY')
check(review.mode === 'REVIEW_ONLY' && review.parentFrozenGate.commit === parent && review.branch === branch, 'PARENT_BRANCH_MODE')
check(review.parentFrozenGate.verified === true && review.status === 'PASS', 'PARENT_AND_STATUS')
check(Object.values(review.authorization).every(value => value === false), 'AUTHORITY_NOT_FALSE')
check(review.sdkCapability.firebaseVersion === '12.11.0' && Object.values(review.sdkCapability.exports).every(Boolean), 'SDK_CAPABILITY')
check(review.currentProviderInventory.some(row => row.actual.includes('ReCaptchaV3Provider')), 'CURRENT_V3_NOT_RECORDED')
check(review.currentProviderInventory.some(row => row.actual.includes('isTokenAutoRefreshEnabled: true')), 'AUTO_REFRESH_NOT_RECORDED')
check(review.providerSelectionMatrix.length === 5 && review.providerSelectionMatrix.map(item => item.case).join('') === 'ABCDE', 'PROVIDER_MATRIX')
check(review.providerSelectionMatrix[0].expected === 'ReCaptchaEnterpriseProvider', 'PILOT_ENTERPRISE_TARGET')
check(review.providerSelectionMatrix[1].expected === 'ReCaptchaV3Provider', 'NON_PILOT_V3_TARGET')
check(review.providerSelectionMatrix[2].expected === 'NO_APP_CHECK_INITIALIZATION', 'NO_KEY_TARGET')
check(review.providerSelectionMatrix[3].expected === 'NO_PRODUCTION_PROVIDER_INITIALIZATION', 'EMULATOR_TARGET')
check(review.providerSelectionMatrix[4].expected === 'DEBUG_TOKEN_DISABLED', 'PILOT_DEBUG_TARGET')
check(review.environmentContract.variable === 'VITE_FIREBASE_APP_CHECK_SITE_KEY' && review.environmentContract.newVariableRequired === false && review.environmentContract.currentPilotValue === 'EMPTY_EXPECTED_UNTIL_GATE_C1', 'ENV_CONTRACT')
check(review.securityBoundary.some(item => item.includes('MODE is not authentication')) && review.securityBoundary.some(item => item.includes('backend verification')), 'SECURITY_BOUNDARY')
check(review.replayProtectionInvariants.length >= 8 && review.replayProtectionInvariants.every(item => item.mustRemain === 'UNCHANGED'), 'REPLAY_INVARIANTS')
check(review.officialFirebaseGuidance.checkedOn === '2026-09-04' && review.officialFirebaseGuidance.sources.length >= 4, 'OFFICIAL_GUIDANCE')
check(review.c1ExternalChangePrerequisites.every(item => item.currentState === 'NOT_EXECUTED'), 'C1_NOT_EXECUTED')
check(Object.values(review.frozenIsolation).every(value => value === 0), 'FROZEN_ARTIFACT')
check(review.testAcceptancePlan.validationCommands.every(item => item.result === 'PASS'), 'VALIDATION_RESULTS')
check(review.finalDecision.result === 'GATE C0 APP CHECK ENTERPRISE PROVIDER CORRECTION REVIEW PASS' && review.finalDecision.designFreeze === 'TARGET DESIGN FROZEN' && review.finalDecision.eligibility === 'ELIGIBLE FOR GATE C0-IMPLEMENTATION AUTHORIZATION', 'FINAL_DECISION')

const approval = await readFile(relativePath(...approvalPath.split('/')), 'utf8')
check(approval.includes('HUMAN-APPROVAL-039') && approval.includes(parent) && approval.includes('No runtime implementation is authorized'), 'APPROVAL_CONTENT')

const firebaseConfig = await readFile(relativePath('src/firebase/config.ts'), 'utf8')
const apiClient = await readFile(relativePath('src/api/apiClient.ts'), 'utf8')
const middleware = await readFile(relativePath('functions/src/middleware.ts'), 'utf8')
const pilotGate = await readFile(relativePath('functions/src/pilotReadiness/pilotGate.ts'), 'utf8')
const offlineQueue = await readFile(relativePath('src/stores/useOfflineQueueStore.ts'), 'utf8')
check(firebaseConfig.includes('ReCaptchaV3Provider') && !firebaseConfig.includes('ReCaptchaEnterpriseProvider'), 'ACTUAL_PROVIDER_INVENTORY')
check(firebaseConfig.includes('initializeAppCheck') && firebaseConfig.includes('isTokenAutoRefreshEnabled: true') && firebaseConfig.includes('getToken(appCheck, false)') && firebaseConfig.includes('getLimitedUseToken(appCheck)'), 'TOKEN_HELPERS')
check(firebaseConfig.includes("appCheckDebugToken && !import.meta.env.PROD") && firebaseConfig.includes('appCheckSiteKey && !useEmulator'), 'DEBUG_EMULATOR_BOUNDARY')
check(apiClient.includes("import.meta.env.MODE === 'test'") && apiClient.includes('await getLimitedUseAppCheckToken()') && apiClient.includes("headers['X-Firebase-AppCheck']"), 'CLIENT_REPLAY_HEADER')
check(middleware.includes('verifyToken(appCheckToken, { consume: true })') && middleware.includes('alreadyConsumed === true') && middleware.includes('APP_CHECK_REPLAY_REJECT'), 'BACKEND_CONSUMPTION')
check(middleware.includes('APP_CHECK_CONSUMPTION_PERMISSION_DENIED') && middleware.includes('APP_CHECK_SERVICE_UNAVAILABLE'), 'BACKEND_FAILURE_CLASSIFICATION')
check(pilotGate.includes('pilotReplayProtectionEnabled: false') && pilotGate.includes('appCheckEnforcementReady: false'), 'DEFAULT_OFF')
check(offlineQueue.includes('OFFLINE_QUEUE_TOKEN_PERSISTENCE_BLOCKED'), 'TOKEN_PERSISTENCE')
for (const [itemPath, expectedHash] of Object.entries(review.sourcePins)) {
  check(await sha256File(itemPath) === expectedHash, `SOURCE_PIN:${itemPath}`)
}

const firebasePackage = await readJson('node_modules/firebase/package.json')
const appCheckSdk = await import('firebase/app-check')
check(firebasePackage.version === review.sdkCapability.firebaseVersion, 'INSTALLED_FIREBASE_VERSION')
check(typeof appCheckSdk.ReCaptchaEnterpriseProvider === 'function' && typeof appCheckSdk.ReCaptchaV3Provider === 'function' && typeof appCheckSdk.getLimitedUseToken === 'function', 'INSTALLED_SDK_EXPORTS')

const protectedPaths = [
  'src', 'functions/src', 'firestore.rules', 'storage.rules', 'firebase.json', '.firebaserc',
  'package.json', 'package-lock.json', 'functions/package.json', 'functions/package-lock.json',
  '.env.development', '.env.production', '.env.pilot', 'tests', 'shared',
  'docs/actorlogy/pilot-readiness-implementation', 'artifacts/pilot-readiness-implementation',
  'docs/actorlogy/firebase-pilot-external-change-review', 'artifacts/firebase-pilot-external-change-review',
  'docs/actorlogy/firebase-pilot-gate-b-acceptance', 'artifacts/firebase-pilot-gate-b-acceptance',
]
check(await git(['diff', '--name-only', parent, '--', ...protectedPaths]) === '', 'PROTECTED_DIFF')

const manifest = await readJson('docs/actorlogy/spec-manifest.json')
const baselineManifest = JSON.parse(await git(['show', `${parent}:docs/actorlogy/spec-manifest.json`]))
check(JSON.stringify(manifest.implementation_allowlist) === JSON.stringify(baselineManifest.implementation_allowlist), 'IMPLEMENTATION_ALLOWLIST_CHANGED')
const paths = manifest.document_registry.map(item => item.path)
const ids = manifest.document_registry.map(item => item.document_id)
check(new Set(paths).size === paths.length && new Set(ids).size === ids.length, 'MANIFEST_DUPLICATE_ID_OR_PATH')
check(registryPaths().every(itemPath => paths.includes(itemPath)), `MANIFEST_COVERAGE:${registryPaths().filter(itemPath => !paths.includes(itemPath)).join(',')}`)
check(manifest.document_registry.filter(item => registryPaths().includes(item.path)).every(item => item.implementation_authority === false && item.real_data_authorized === false), 'C0_MANIFEST_AUTHORITY')
for (const entry of manifest.document_registry) {
  try { check(entry.sha256 === await sha256File(entry.path), `MANIFEST_INTEGRITY:${entry.path}`) } catch { errors.push(`MANIFEST_MISSING:${entry.path}`) }
}

for (const itemPath of [artifactPath, ...expectedDocs.map(name => `${docsDirectory}/${name}`)]) {
  const content = await readFile(relativePath(...itemPath.split('/')), 'utf8')
  check(!/AIza[0-9A-Za-z_-]{20,}/.test(content), `SECRET_LITERAL:${itemPath}`)
}

if (errors.length) {
  errors.forEach(error => console.error(`FAIL: ${error}`))
  console.error(`Gate C0 review validator FAIL (${errors.length} failures)`)
  process.exitCode = 1
} else {
  console.log('Gate C0 repository evidence validator PASS')
  console.log('Provider matrix/environment/security/replay/frozen scope/Manifest integrity PASS')
  console.log(review.finalDecision.result)
  console.log(review.finalDecision.designFreeze)
  console.log(review.finalDecision.eligibility)
}
