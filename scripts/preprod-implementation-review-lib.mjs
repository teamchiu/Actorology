import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const reviewPath = path.join(root, 'shared', 'preproduction-hardening-implementation-review', 'preproduction-hardening-implementation-review.v0.1.json')
export const apphrPath = path.join(root, 'shared', 'preproduction-hardening-review', 'preproduction-hardening-review.v0.1.json')
export const documentRoot = path.join(root, 'docs', 'actorlogy', 'preproduction-hardening-implementation-review')
export const artifactPath = path.join(root, 'artifacts', 'preproduction-hardening-implementation-review', 'preproduction-hardening-implementation-review.aphir-0.1-draft.json')

export async function readJson(target) { return JSON.parse(await readFile(target, 'utf8')) }
export async function sha256(target) { return createHash('sha256').update(await readFile(target)).digest('hex') }
export function jsonSha(value) { return createHash('sha256').update(JSON.stringify(value)).digest('hex') }
export function table(rows, columns) {
  const clean = value => String(value ?? 'NOT_FOUND').replaceAll('|', '\\|').replaceAll('\n', ' ')
  return `| ${columns.join(' | ')} |\n| ${columns.map(() => '---').join(' | ')} |\n${rows.map(row => `| ${columns.map(column => clean(row[column])).join(' | ')} |`).join('\n')}\n`
}
export function bullets(values) { return values.map(value => `- ${typeof value === 'string' ? value : JSON.stringify(value)}`).join('\n') }
export function notices(review) { return `${review.requiredNotices.map(item => `> ${item}`).join('\n')}\n\n` }
export async function loadReview() { return readJson(reviewPath) }

function hasDiff(baseline, paths) {
  try {
    execFileSync('git', ['diff', '--quiet', baseline, '--', ...paths], { cwd: root, stdio: 'ignore' })
    return false
  } catch { return true }
}

export async function validateReview(review) {
  const errors = []
  const m = review.metadata
  const falseFlags = [
    'preproductionHardeningImplementationAuthorized', 'productionWriteAuthorized', 'productionPilotAuthorized',
    'migrationAuthorized', 'canonicalPrimaryAuthorized', 'rulesChangeAuthorized', 'appCheckChangeAuthorized',
    'firebaseConfigChangeAuthorized', 'directReadAuthorized', 'productionDataAccessAuthorized',
    'deploymentAuthorized', 'backfillAuthorized',
  ]
  if (m.reviewId !== 'APHIR-001' || m.reviewVersion !== 'APHIR-0.1-DRAFT' ||
      m.hardeningReviewVersion !== 'APPHR-0.1-DRAFT' || m.status !== 'IMPLEMENTATION_AUTHORIZATION_REVIEW' ||
      m.baselineCommit !== '8e077f8eac573e339f3cb686023e60f360febaf3') errors.push('METADATA_INVALID')
  for (const flag of falseFlags) if (m[flag] !== false) errors.push(`AUTHORIZATION_FLAG_TRUE:${flag}`)
  for (const notice of ['REVIEW ONLY', 'IMPLEMENTATION NOT AUTHORIZED', 'PRODUCTION WRITE NOT AUTHORIZED', 'PRODUCTION PILOT NOT AUTHORIZED', 'RULES CHANGE NOT AUTHORIZED', 'APP CHECK CHANGE NOT AUTHORIZED', 'MIGRATION NOT AUTHORIZED', 'DEPLOYMENT NOT AUTHORIZED']) {
    if (!review.requiredNotices.includes(notice)) errors.push(`NOTICE_MISSING:${notice}`)
  }

  for (const [name, pin] of Object.entries(review.frozenPins)) {
    let actual = 'NOT_FOUND'
    try { actual = await sha256(path.join(root, ...pin.path.split('/'))) } catch {}
    if (actual !== pin.sha256) errors.push(`FROZEN_PIN_DRIFT:${name}`)
  }

  const evidence = [
    ['src/firebase/config.ts', 'initializeAppCheck(app'],
    ['src/firebase/config.ts', 'if (!appCheck) return null'],
    ['src/api/apiClient.ts', "headers['X-Firebase-AppCheck']"],
    ['functions/src/middleware.ts', "process.env.REQUIRE_APP_CHECK === 'true'"],
    ['functions/src/middleware.ts', 'getAppCheck().verifyToken(appCheckToken)'],
    ['functions/src/index.ts', 'setupAppCheckMiddleware(app);'],
    ['functions/src/routes/auth.ts', "authRouter.get('/healthz'"],
    ['functions/src/routes/auth.ts', "authRouter.post('/auth/check-email'"],
    ['functions/src/writePath/featureGates.ts', "value === 'true'"],
    ['functions/src/writePath/featureGates.ts', '/^demo-[A-Za-z0-9_-]+$/.test(projectId)'],
    ['firestore.rules', 'match /{path=**}'],
    ['firestore.rules', 'allow read, write: if false;'],
  ]
  for (const [relative, symbol] of evidence) {
    const source = await readFile(path.join(root, ...relative.split('/')), 'utf8')
    if (!source.includes(symbol)) errors.push(`SOURCE_EVIDENCE_MISSING:${relative}#${symbol}`)
  }

  const appCheckFields = ['filePath', 'symbol', 'currentBehavior', 'environmentControl', 'productionBehavior', 'emulatorBehavior', 'failureBehavior', 'testCoverage']
  if (review.appCheckInventory.length < 8 || review.appCheckInventory.some(row => appCheckFields.some(field => !row[field])) || review.appCheckPartialReasons.length < 8) errors.push('APP_CHECK_INVENTORY_INCOMPLETE')
  if (review.appCheckImplementationCandidate.targetBehavior.productionCandidate.includes('verified App Check') === false || review.appCheckImplementationCandidate.targetBehavior.legacy.includes('unchanged') === false) errors.push('APP_CHECK_CANDIDATE_INVALID')
  if (review.featureGateInventory.length !== 4 || review.featureGateInventory.some(row => row.default !== false || row.clientControllable !== false)) errors.push('FEATURE_GATE_INVENTORY_INVALID')
  if (review.featureGateImplementationCandidate.productionProjectId !== 'PRODUCT_OWNER_DECISION_REQUIRED') errors.push('PRODUCTION_PROJECT_DECISION_INVENTED')
  if (review.firestoreRulesDecision.decision !== 'NO_RULES_CHANGE_REQUIRED_FOR_FIRST_HARDENING' || review.firestoreRulesDecision.allowedRulesFiles.length !== 0) errors.push('RULES_DECISION_INVALID')

  const direct = review.directReadDecision
  if (direct.ACTOR_SELF_READ !== 'DEFER_IMPLEMENTATION' || direct.ACTOR_CROSS_USER_READ !== 'DENY' || direct.TEAM_CHIU_PROJECT_SCOPED_READ !== 'DEFER_IMPLEMENTATION' || direct.PRODUCTION_INDIVIDUAL_READ !== 'DENY' || direct.RESEARCH_READ !== 'SEPARATE_AUTHORIZATION_REQUIRED' || direct.clientCanonicalReadFilesAllowed !== false) errors.push('DIRECT_READ_DECISION_INVALID')
  if (review.serverAuthorityImpact.classification !== 'READ_ONLY_FROZEN_DEPENDENCY' || review.serverAuthorityImpact.decision !== 'NO_MEANING_CHANGE_REQUIRED' || review.serverAuthorityImpact.clientIdentityTrusted !== false) errors.push('SERVER_AUTHORITY_IMPACT_INVALID')
  if (review.observabilityImplementationScope.prohibited.length < 10 || review.rollbackReconciliationScope.automaticDataMutation !== false) errors.push('PRIVACY_OR_RECONCILIATION_INVALID')
  if (review.rulesEmulatorTestPlan.length !== 7 || review.functionsEmulatorTestPlan.length !== 12 || review.browserE2EImplementationPlan.scenarios.length !== 10 || review.browserE2EImplementationPlan.execution !== 'NOT_RUN_REVIEW_ONLY') errors.push('TEST_PLAN_INCOMPLETE')

  const matrixFields = ['filePath', 'symbol', 'classification', 'changePurpose', 'securityImpact', 'requiresEmulator', 'requiresRulesTest', 'requiresBrowserE2E', 'rollbackImpact']
  const classifications = new Set(['ALLOW_IMPLEMENTATION_CANDIDATE', 'NEW_FILE_CANDIDATE', 'READ_ONLY_DEPENDENCY', 'PROHIBITED'])
  if (review.implementationFileMatrix.length < 25 || review.implementationFileMatrix.some(row => matrixFields.some(field => !(field in row)) || !classifications.has(row.classification))) errors.push('IMPLEMENTATION_FILE_MATRIX_INVALID')
  const candidate = review.implementationAllowlistCandidate
  if (candidate.allowedRulesFiles.length !== 0 || candidate.rulesDecision !== 'NO_RULES_CHANGE_REQUIRED_FOR_FIRST_HARDENING' || candidate.defaultGateState !== 'OFF' || candidate.productionProjectPolicy !== 'PRODUCT_OWNER_DECISION_REQUIRED_AND_EXACT_MATCH_FAIL_CLOSED' || candidate.directReadPolicy !== 'ALL_CANONICAL_CLIENT_DIRECT_READS_INACTIVE' || candidate.productionDataPolicy !== 'INDIVIDUAL_RAW_RESPONSE_READ_DENY' || candidate.manifestImplementationAllowlistModified !== false) errors.push('IMPLEMENTATION_ALLOWLIST_CANDIDATE_INVALID')
  for (const prohibited of ['firestore.rules', 'storage.rules', 'firebase.json', '.firebaserc', 'src/routes/**', 'src/components/**']) if (!candidate.prohibitedFiles.includes(prohibited)) errors.push(`PROHIBITED_FILE_MISSING:${prohibited}`)

  const apphr = await readJson(apphrPath)
  const apphrThreatIds = new Set(apphr.threatScenarios.map(row => row.threatId))
  const traceIds = new Set(review.threatControlTraceability.map(row => row.threatId))
  const traceFields = ['threatId', 'existingControl', 'implementationCandidate', 'testRequirement', 'remainingRisk', 'authorizationNeeded', 'priority']
  if (review.threatControlTraceability.length !== 34 || traceIds.size !== 34 || [...apphrThreatIds].some(id => !traceIds.has(id)) || review.threatControlTraceability.some(row => traceFields.some(field => !row[field]))) errors.push('THREAT_TRACEABILITY_INCOMPLETE')
  if (review.unresolvedP0P1.length !== 0) errors.push('UNRESOLVED_P0_P1')
  if (!review.remainingBlockers.includes('Explicit implementation authorization remains inactive')) errors.push('IMPLEMENTATION_AUTHORITY_BLOCKER_MISSING')

  const protectedPaths = [
    'functions/src', 'firestore.rules', 'storage.rules', 'firebase.json', '.firebaserc',
    'src/routes', 'src/components', 'src/services', 'src/api', 'src/stores', 'src/firebase',
    'shared/measurement-registry', 'shared/runtime-data-contract', 'shared/questionnaire-definition',
    'shared/runtime-read-adapter', 'shared/shadow-compatibility', 'shared/write-migration-design',
    'shared/write-path-implementation-review', 'shared/preproduction-hardening-review',
  ]
  if (hasDiff(m.baselineCommit, protectedPaths)) errors.push('STEP2G_PROTECTED_DIFF')

  const manifest = await readJson(path.join(root, 'docs', 'actorlogy', 'spec-manifest.json'))
  if (jsonSha(manifest.implementation_allowlist) !== 'dc701c7276711c039313bff23ca948ac0230186c312d72e8927a913421aa92c5') errors.push('PRODUCTION_IMPLEMENTATION_ALLOWLIST_DRIFT')
  const ids = new Set()
  const paths = new Set()
  for (const entry of manifest.document_registry) {
    if (ids.has(entry.document_id)) errors.push(`MANIFEST_DUPLICATE_ID:${entry.document_id}`)
    if (paths.has(entry.path)) errors.push(`MANIFEST_DUPLICATE_PATH:${entry.path}`)
    if (path.isAbsolute(entry.path)) errors.push(`MANIFEST_ABSOLUTE_PATH:${entry.document_id}`)
    ids.add(entry.document_id)
    paths.add(entry.path)
    let actual = 'NOT_FOUND'
    try { actual = await sha256(path.join(root, ...entry.path.split('/'))) } catch {}
    if (actual !== entry.sha256) errors.push(`MANIFEST_HASH_MISMATCH:${entry.document_id}`)
  }
  const approval020 = manifest.document_registry.find(entry => entry.document_id === 'HUMAN-APPROVAL-020')
  const source = manifest.document_registry.find(entry => entry.document_id === 'APHIR-SOURCE')
  const docs = manifest.document_registry.filter(entry => entry.path.startsWith('docs/actorlogy/preproduction-hardening-implementation-review/'))
  if (!approval020 || approval020.implementation_authority !== false || approval020.real_data_authorized !== false) errors.push('MANIFEST_APPROVAL_020_INVALID')
  if (!source || source.version !== 'APHIR-0.1-DRAFT' || source.classification !== 'AUTHORITATIVE_PROVISIONAL' || source.implementation_authority !== false || source.real_data_authorized !== false) errors.push('MANIFEST_APHIR_SOURCE_INVALID')
  if (docs.length !== 17 || docs.some(entry => entry.version !== 'APHIR-0.1-DRAFT' || entry.classification !== 'AUTHORITATIVE_PROVISIONAL' || entry.implementation_authority !== false || entry.real_data_authorized !== false)) errors.push('MANIFEST_APHIR_DOCUMENTS_INVALID')

  const gate = review.finalGate
  if (gate.result !== 'STEP 2H PRE-PRODUCTION HARDENING IMPLEMENTATION AUTHORIZATION REVIEW PASS' || gate.eligibility !== 'ELIGIBLE FOR PRE-PRODUCTION HARDENING IMPLEMENTATION AUTHORIZATION' || Object.entries(gate).filter(([key]) => key.endsWith('Authorization')).some(([, value]) => value !== 'NOT ACTIVE')) errors.push('FINAL_GATE_INVALID')
  return [...new Set(errors)]
}
