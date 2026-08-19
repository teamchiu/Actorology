import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const reviewPath = path.join(root, 'shared', 'preproduction-hardening-review', 'preproduction-hardening-review.v0.1.json')
export const documentRoot = path.join(root, 'docs', 'actorlogy', 'preproduction-hardening')
export const artifactPath = path.join(root, 'artifacts', 'preproduction-hardening', 'preproduction-hardening-review.apphr-0.1-draft.json')

export async function readJson(target) { return JSON.parse(await readFile(target, 'utf8')) }
export async function sha256(target) { return createHash('sha256').update(await readFile(target)).digest('hex') }
export function jsonSha(value) { return createHash('sha256').update(JSON.stringify(value)).digest('hex') }
export function table(rows, columns) {
  const clean = value => String(value ?? 'NOT_FOUND').replaceAll('|', '\\|').replaceAll('\n', ' ')
  return `| ${columns.join(' | ')} |\n| ${columns.map(() => '---').join(' | ')} |\n${rows.map(row => `| ${columns.map(column => clean(row[column])).join(' | ')} |`).join('\n')}\n`
}
export function bullets(values) { return values.map(value => `- ${typeof value === 'string' ? value : JSON.stringify(value)}`).join('\n') }
export function settings(value) { return table(Object.entries(value).map(([setting, decision]) => ({ setting, decision: typeof decision === 'object' ? JSON.stringify(decision) : decision })), ['setting', 'decision']) }
export function notices(review) { return `${review.requiredNotices.map(item => `> ${item}`).join('\n')}\n\n` }

export async function loadReview() { return readJson(reviewPath) }

function committedOrWorkingDiff(baseline, paths) {
  try {
    execFileSync('git', ['diff', '--quiet', baseline, '--', ...paths], { cwd: root, stdio: 'ignore' })
    return false
  } catch { return true }
}

export async function validateReview(review) {
  const errors = []
  const m = review.metadata
  const falseFlags = [
    'productionWriteAuthorized', 'productionPilotAuthorized', 'canonicalPrimaryAuthorized',
    'migrationAuthorized', 'backfillAuthorized', 'deploymentAuthorized', 'rulesChangeAuthorized',
    'appCheckChangeAuthorized', 'directReadAuthorized', 'productionDataAccessAuthorized',
  ]
  if (m.reviewId !== 'APPHR-001' || m.reviewVersion !== 'APPHR-0.1-DRAFT' ||
      m.status !== 'PREPRODUCTION_HARDENING_DESIGN_REVIEW' || m.step2fStatus !== 'FINAL_ACCEPTED_AND_FROZEN') errors.push('METADATA_INVALID')
  for (const flag of falseFlags) if (m[flag] !== false) errors.push(`AUTHORIZATION_FLAG_TRUE:${flag}`)
  const requiredNotices = ['DESIGN REVIEW ONLY','PRODUCTION WRITE NOT AUTHORIZED','PILOT NOT AUTHORIZED','RULES CHANGE NOT AUTHORIZED','APP CHECK CHANGE NOT AUTHORIZED','MIGRATION NOT AUTHORIZED','DEPLOYMENT NOT AUTHORIZED']
  for (const notice of requiredNotices) if (!review.requiredNotices.includes(notice)) errors.push(`NOTICE_MISSING:${notice}`)

  for (const [name, pin] of Object.entries(review.frozenPins)) {
    const target = path.join(root, ...pin.path.split('/'))
    let actual = 'NOT_FOUND'
    try { actual = await sha256(target) } catch {}
    if (actual !== pin.sha256) errors.push(`FROZEN_PIN_DRIFT:${name}`)
  }

  const evidence = [
    ['src/firebase/config.ts', 'initializeAppCheck(app'],
    ['src/firebase/config.ts', "appCheckSiteKey && !useEmulator"],
    ['src/api/apiClient.ts', "headers['X-Firebase-AppCheck']"],
    ['functions/src/middleware.ts', 'process.env.REQUIRE_APP_CHECK'],
    ['functions/src/middleware.ts', 'getAppCheck().verifyToken(appCheckToken)'],
    ['functions/src/index.ts', 'setupAppCheckMiddleware(app)'],
    ['firestore.rules', 'match /checkins/{checkinId}'],
    ['firestore.rules', 'allow create, update, delete: if false;'],
    ['firestore.rules', 'match /{path=**}'],
  ]
  for (const [relative, symbol] of evidence) {
    const source = await readFile(path.join(root, ...relative.split('/')), 'utf8')
    if (!source.includes(symbol)) errors.push(`SOURCE_EVIDENCE_MISSING:${relative}#${symbol}`)
  }

  const inventoryFields = ['filePath','symbol','environmentCondition','enforcementMode','emulatorBehavior','productionBehavior','failureBehavior','fallbackBehavior','testCoverage','classification']
  const classifications = new Set(['IMPLEMENTED','PARTIAL','NOT_IMPLEMENTED','NOT_APPLICABLE'])
  if (review.appCheckReview.overallStatus !== 'PARTIAL' || review.appCheckReview.productionPilotBlocker !== true ||
      review.appCheckReview.inventory.length < 6 || review.appCheckReview.inventory.some(row => inventoryFields.some(field => !(field in row)) || !classifications.has(row.classification))) errors.push('APP_CHECK_INVENTORY_INVALID')
  const target = review.appCheckTargetDesign
  if (target.production !== 'REQUIRED' || target.emulator !== 'EXPLICIT_LOCAL_BYPASS_PERMITTED' || target.unknownEnvironment !== 'DENY_FAIL_CLOSED' || target.clientBypass !== 'IMPOSSIBLE_SERVER_OWNED_DECISION') errors.push('APP_CHECK_TARGET_INVALID')

  const direct = Object.fromEntries(review.directReadPolicy.map(row => [row.policy, row.decision]))
  if (direct.ACTOR_SELF_READ !== 'ALLOW_CANDIDATE' || direct.ACTOR_CROSS_USER_READ !== 'DENY' || direct.TEAM_CHIU_PROJECT_SCOPED_READ !== 'DEFER' || direct.PRODUCTION_INDIVIDUAL_READ !== 'DENY' || direct.RESEARCH_READ !== 'SEPARATE_AUTHORIZATION_REQUIRED') errors.push('DIRECT_READ_POLICY_INVALID')
  if (!review.firestoreRulesInventory.every(row => row.defaultDeny === true) || review.canonicalRulesDesign.collectionPlaceholder !== 'CANONICAL_PRODUCTION_PATH_PRODUCT_OWNER_DECISION_REQUIRED') errors.push('RULES_DESIGN_INVALID')
  if (review.featureGateHardening.default !== false || review.featureGateHardening.clientMutable !== false || review.featureGateHardening.failureMatrix.some(row => row.decision !== false) || Object.values(review.featureGateHardening.clientActivationChannels).some(Boolean)) errors.push('FEATURE_GATE_FAIL_CLOSED_INVALID')
  if (review.environmentProjectGuard.some(row => row.environment !== 'EMULATOR' && row.canonicalWriteCandidateAllowed !== false)) errors.push('NON_EMULATOR_WRITE_CANDIDATE_ENABLED')
  if (review.collectionBoundary.sameNamePermitted !== false || review.collectionBoundary.collectionCreationAuthorized !== false) errors.push('COLLECTION_BOUNDARY_INVALID')
  if (review.serverWriteAuthority.clientDirectWrite !== false || review.serverWriteAuthority.implementationAuthorized !== false) errors.push('SERVER_AUTHORITY_INVALID')
  if (review.idempotencyHardening.scope.join('|') !== 'authenticatedActorId|verifiedProjectId|productionDayKey|questionnaireVersion|idempotencyKey') errors.push('IDEMPOTENCY_SCOPE_INVALID')
  for (const field of ['storageLifetime','conflictRetention','retryWindow']) if (review.idempotencyHardening[field] !== 'PRODUCT_OWNER_DECISION_REQUIRED') errors.push(`IDEMPOTENCY_DECISION_INVENTED:${field}`)
  if (review.rollbackRunbook.length !== 12 || new Set(review.rollbackRunbook.map(row => row.step)).size !== 12) errors.push('ROLLBACK_RUNBOOK_INVALID')
  const owners = new Set(review.reconciliationOperatingModel.map(row => row.owner))
  for (const owner of ['Detection Owner','Technical Operator','TEAM CHIU Operational Reviewer','Product Owner Approval']) if (!owners.has(owner)) errors.push(`RECONCILIATION_OWNER_MISSING:${owner}`)
  if (review.reconciliationOperatingModel.some(row => ['input','allowedAction','prohibitedAction','evidence','escalation'].some(field => !row[field]))) errors.push('RECONCILIATION_STAGE_INCOMPLETE')
  const allowed = new Set(review.observabilityContract.allowed)
  if (review.observabilityContract.prohibited.some(field => allowed.has(field)) || review.observabilityContract.freeTextAllowed !== false) errors.push('OBSERVABILITY_PRIVACY_INVALID')
  if (review.alerting.length < 9 || review.alerting.some(row => !row.eventClass || !row.severityClass || !row.operatorAction || !row.automaticGateAction || !row.productOwnerEscalation)) errors.push('ALERTING_INCOMPLETE')

  const threats = review.threatScenarios
  const threatIds = new Set(threats.map(row => row.threatId))
  const threatFields = ['threatId','surface','currentControl','requiredFutureControl','expectedFailClosedBehavior','testType','authorizationNeeded','likelihood','impact','priority','threat']
  if (threats.length < 30 || threatIds.size !== threats.length || threats.some(row => !/^TM-\d{3}$/.test(row.threatId) || threatFields.some(field => !row[field]))) errors.push('THREAT_MODEL_INCOMPLETE')
  if (!new Set(threats.map(row => row.threat)).has('Production escape')) errors.push('PRODUCTION_ESCAPE_THREAT_MISSING')
  if (review.emulatorHardeningMatrix.length < 20 || review.browserE2EMatrix.length < 15) errors.push('TEST_MATRIX_INCOMPLETE')
  if (review.deploymentPreflight.length < 19 || review.pilotEntryCriteria.length < 11 || review.pilotStopCriteria.length < 11) errors.push('PILOT_GATE_INCOMPLETE')
  if (review.bodyRegionAndSupport.approvedBodyRegionCodeCount !== 0 || review.bodyRegionAndSupport.bodyRegionAnswered !== 'BLOCKED' || review.bodyRegionAndSupport.supportStatus !== 'DEFERRED' || review.bodyRegionAndSupport.automaticPilotInclusion !== false) errors.push('BODY_SUPPORT_BOUNDARY_INVALID')
  if (!Object.values(review.validationPolicy).every(value => value === true || value === 'NOT_RUN_DESIGN_REVIEW_ONLY')) errors.push('VALIDATION_POLICY_INVALID')
  if (review.finalGate.productionWriteAuthorization !== 'NOT ACTIVE' || review.finalGate.productionPilotAuthorization !== 'NOT ACTIVE' || review.finalGate.migrationAuthorization !== 'NOT ACTIVE' || review.finalGate.canonicalPrimaryAuthorization !== 'NOT ACTIVE') errors.push('FINAL_AUTHORITY_INVALID')

  const manifest = await readJson(path.join(root, 'docs', 'actorlogy', 'spec-manifest.json'))
  if (jsonSha(manifest.implementation_allowlist) !== 'dc701c7276711c039313bff23ca948ac0230186c312d72e8927a913421aa92c5') errors.push('PRODUCTION_IMPLEMENTATION_ALLOWLIST_DRIFT')
  const registryIds = new Set()
  const registryPaths = new Set()
  for (const entry of manifest.document_registry) {
    if (registryIds.has(entry.document_id)) errors.push(`MANIFEST_DUPLICATE_ID:${entry.document_id}`)
    if (registryPaths.has(entry.path)) errors.push(`MANIFEST_DUPLICATE_PATH:${entry.path}`)
    registryIds.add(entry.document_id)
    registryPaths.add(entry.path)
    if (!manifest.recognized_classifications.includes(entry.classification)) errors.push(`MANIFEST_CLASSIFICATION_INVALID:${entry.document_id}`)
    const target = path.isAbsolute(entry.path) ? entry.path : path.join(root, ...entry.path.split('/'))
    let actual = 'NOT_FOUND'
    try { actual = await sha256(target) } catch {}
    if (actual !== entry.sha256) errors.push(`MANIFEST_HASH_MISMATCH:${entry.document_id}`)
  }
  const approval019 = manifest.document_registry.find(entry => entry.document_id === 'HUMAN-APPROVAL-019')
  if (!approval019 || approval019.version !== '1.0.0' || approval019.classification !== 'AUTHORITATIVE_CONTRACT' || approval019.implementation_authority !== false || approval019.real_data_authorized !== false) errors.push('MANIFEST_APPROVAL_019_INVALID')
  const apphrSource = manifest.document_registry.find(entry => entry.document_id === 'APPHR-SOURCE')
  if (!apphrSource || apphrSource.version !== 'APPHR-0.1-DRAFT' || apphrSource.classification !== 'AUTHORITATIVE_PROVISIONAL' || apphrSource.implementation_authority !== false || apphrSource.real_data_authorized !== false) errors.push('MANIFEST_APPHR_SOURCE_INVALID')
  const apphrDocs = manifest.document_registry.filter(entry => entry.path.startsWith('docs/actorlogy/preproduction-hardening/'))
  if (apphrDocs.length !== 23 || apphrDocs.some(entry => entry.version !== 'APPHR-0.1-DRAFT' || entry.classification !== 'AUTHORITATIVE_PROVISIONAL' || entry.implementation_authority !== false || entry.real_data_authorized !== false)) errors.push('MANIFEST_APPHR_DOCUMENTS_INVALID')
  const frozenPaths = [
    'functions/src/routes/me.ts', 'functions/src/writePath', 'src/routes', 'src/components', 'src/services', 'src/api', 'src/stores', 'src/firebase',
    'firestore.rules', 'storage.rules', 'firebase.json', '.firebaserc', 'shared/measurement-registry', 'shared/runtime-data-contract',
    'shared/questionnaire-definition', 'shared/runtime-read-adapter', 'shared/shadow-compatibility', 'shared/write-migration-design', 'shared/write-path-implementation-review',
  ]
  if (committedOrWorkingDiff(m.baselineCommit, frozenPaths)) errors.push('STEP2F_FROZEN_OR_RUNTIME_DIFF')
  return [...new Set(errors)]
}
