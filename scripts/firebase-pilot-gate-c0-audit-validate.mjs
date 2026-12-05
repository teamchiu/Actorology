import { readFile } from 'node:fs/promises'
import {
  approvalPath, artifactPath, assert, auditPaths, git, gitFile, lines, parent,
  readJson, relativePath, sha256File, target,
} from './firebase-pilot-gate-c0-audit-lib.mjs'

const checks = []
const check = (condition, code) => {
  assert(condition, code)
  checks.push(code)
}

const source = await gitFile(target, 'src/firebase/config.ts')
check(/ReCaptchaEnterpriseProvider/.test(source), 'ENTERPRISE_IMPORT_PRESENT')
check(/ReCaptchaV3Provider/.test(source), 'V3_IMPORT_PRESENT')
check(/typeof window !== 'undefined' && appCheckSiteKey && !useEmulator/.test(source), 'INITIALIZATION_BOUNDARY_PRESERVED')
check(/import\.meta\.env\.MODE === 'pilot'[\s\S]*new ReCaptchaEnterpriseProvider\(appCheckSiteKey\)[\s\S]*new ReCaptchaV3Provider\(appCheckSiteKey\)/.test(source), 'PROVIDER_MATRIX_SOURCE')
check(/initializeAppCheck\(app,[\s\S]*provider,[\s\S]*isTokenAutoRefreshEnabled: true/.test(source), 'AUTO_REFRESH_TRUE')
check(/appCheckDebugToken && !import\.meta\.env\.PROD/.test(source), 'DEBUG_TOKEN_PRODUCTION_GUARD')
check(/getToken\(appCheck, false\)/.test(source), 'STANDARD_TOKEN_SEMANTICS')
check(/getLimitedUseToken\(appCheck\)/.test(source), 'LIMITED_USE_TOKEN_SEMANTICS')

const unchangedPaths = [
  'src/api/apiClient.ts', 'functions/src/middleware.ts', 'functions/src/pilotReadiness/pilotGate.ts',
  'firestore.rules', 'storage.rules', 'firebase.json', '.firebaserc', 'package.json', 'package-lock.json',
  'functions/package.json', 'functions/package-lock.json', '.env.example',
]
for (const file of unchangedPaths) {
  check(await git(['rev-parse', `${parent}:${file}`]) === await git(['rev-parse', `${target}:${file}`]), `UNCHANGED:${file}`)
}
check(lines(await git(['diff', '--name-only', `${parent}..${target}`, '--', 'functions/src'])).length === 0, 'FUNCTIONS_SOURCE_DIFF_ZERO')
check(lines(await git(['diff', '--name-only', `${parent}..${target}`, '--', 'shared'])).length === 0, 'SHARED_REGISTRY_DIFF_ZERO')
check(lines(await git(['diff', '--name-only', `${parent}..${target}`, '--', '.env', '.env.development', '.env.production', '.env.pilot', '.env.example'])).length === 0, 'ENV_COMMITTED_DIFF_ZERO')

const apiClient = await gitFile(target, 'src/api/apiClient.ts')
check(/name\.toLowerCase\(\) === 'x-firebase-appcheck'/.test(apiClient), 'CALLER_HEADER_REMOVED')
check(/await getAppCheckToken\(\)/.test(apiClient), 'STANDARD_API_TOKEN_PATH')
check(/await getLimitedUseAppCheckToken\(\)/.test(apiClient), 'LIMITED_API_TOKEN_PATH')
check(/import\.meta\.env\.MODE === 'test'/.test(apiClient), 'LIMITED_PATH_TEST_ONLY')

const middleware = await gitFile(target, 'functions/src/middleware.ts')
check(/verifyToken\(appCheckToken, \{ consume: true \}\)/.test(middleware), 'BACKEND_CONSUME_TRUE')
check(/APP_CHECK_REPLAY_REJECT/.test(middleware), 'REPLAY_401_CONTRACT')
check(/APP_CHECK_CONSUMPTION_PERMISSION_DENIED/.test(middleware), 'IAM_503_CONTRACT')
check(/APP_CHECK_SERVICE_UNAVAILABLE/.test(middleware), 'SERVICE_503_CONTRACT')
const pilotGate = await gitFile(target, 'functions/src/pilotReadiness/pilotGate.ts')
check(/pilotReplayProtectionEnabled: false/.test(pilotGate) && /failureCode: 'DEFAULT_OFF'/.test(pilotGate), 'REPLAY_DEFAULT_OFF')

const targetDiff = await git(['diff', '-U0', `${parent}..${target}`])
check(!/VITE_[A-Z0-9_]*ENTERPRISE/.test(targetDiff), 'NO_ENTERPRISE_ENV_VARIABLE')
check(!/(AIza[0-9A-Za-z_-]{30,}|ya29\.[0-9A-Za-z_-]+|1\/\/[0-9A-Za-z_-]+|client_secret|private_key)/i.test(targetDiff), 'NO_CREDENTIAL_SHAPED_DIFF')
check(!/(firebase\s+deploy|gcloud[\s\S]{0,80}(services enable|add-iam-policy-binding|keys create)|appcheck:register)/i.test(targetDiff), 'NO_CLOUD_MUTATION_COMMAND_DIFF')

const artifact = await readJson(artifactPath)
check(artifact.auditTarget === target && artifact.frozenParent === parent, 'ARTIFACT_BASELINES')
check(artifact.status === 'PASS', 'ARTIFACT_PASS')
check(artifact.testResults.fullUnit.passed === 338 && artifact.testResults.fullUnit.skipped === 40, 'FULL_UNIT_BASELINE')
check(artifact.testResults.pilotReadinessLocal.passed === 30 && artifact.testResults.pilotReadinessLocal.skipped === 0, 'PILOT_READINESS_LOCAL_REGRESSION')
check(artifact.testResults.preproductionFunctionsEmulator.passed === 14 && artifact.testResults.preproductionFunctionsEmulator.skipped === 0, 'PREPRODUCTION_FUNCTIONS_REGRESSION')
check(artifact.testResults.preproductionRulesEmulator.passed === 7 && artifact.testResults.preproductionRulesEmulator.skipped === 0, 'PREPRODUCTION_RULES_REGRESSION')
check(artifact.testResults.canonicalWriteEmulator.passed === 38 && artifact.testResults.canonicalWriteEmulator.skipped === 0, 'CANONICAL_WRITE_REGRESSION')
check(Object.values(artifact.authorities).every(value => value === false), 'ALL_EXTERNAL_AUTHORITIES_FALSE')
check(artifact.hostedE2E.executed === false, 'HOSTED_E2E_NOT_EXECUTED')

const approval = await readFile(relativePath(...approvalPath.split('/')), 'utf8')
check(/Status: ACTIVE/.test(approval) && approval.includes(target) && approval.includes(parent), 'APPROVAL_041_ACTIVE')

const manifest = await readJson('docs/actorlogy/spec-manifest.json')
const ids = manifest.document_registry.map(item => item.document_id)
const paths = manifest.document_registry.map(item => item.path)
check(new Set(ids).size === ids.length, 'MANIFEST_DUPLICATE_ID_ZERO')
check(new Set(paths).size === paths.length, 'MANIFEST_DUPLICATE_PATH_ZERO')
for (const entry of manifest.document_registry) {
  check(await sha256File(entry.path) === entry.sha256, `MANIFEST_HASH:${entry.document_id}`)
}
const auditEntries = manifest.document_registry.filter(item => item.document_id === 'HUMAN-APPROVAL-041' || item.document_id.startsWith('GATE-C0-AUDIT-'))
check(auditEntries.length === auditPaths.length, 'AUDIT_MANIFEST_ENTRY_COUNT')
check(auditEntries.every(item => item.implementation_authority === false && item.real_data_authorized === false), 'AUDIT_AUTHORITIES_FALSE')

const targetManifest = JSON.parse(await gitFile(target, 'docs/actorlogy/spec-manifest.json'))
const implementationEntries = manifest.document_registry.filter(item => item.document_id.startsWith('GATE-C0-IMPLEMENTATION-'))
const targetImplementationEntries = targetManifest.document_registry.filter(item => item.document_id.startsWith('GATE-C0-IMPLEMENTATION-'))
check(JSON.stringify(implementationEntries) === JSON.stringify(targetImplementationEntries), 'IMPLEMENTATION_AUTHORITY_ENTRIES_UNCHANGED')
check(JSON.stringify(manifest.implementation_allowlist) === JSON.stringify(targetManifest.implementation_allowlist), 'IMPLEMENTATION_ALLOWLIST_UNCHANGED')

console.log(`Gate C0 independent audit validation PASS (${checks.length} direct checks plus ${manifest.document_registry.length} manifest hashes)`)
console.log('GATE C0 ENTERPRISE PROVIDER INDEPENDENT IMPLEMENTATION AUDIT PASS')
console.log('GATE C0 IMPLEMENTATION FINAL ACCEPTED AND FROZEN')
console.log('ELIGIBLE FOR GATE C1 EXTERNAL APP CHECK CHANGE REVIEW')
