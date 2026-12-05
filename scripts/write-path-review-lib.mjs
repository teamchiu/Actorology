import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const reviewPath = path.join(root, 'shared', 'write-path-implementation-review', 'write-path-implementation-review.v0.1.json')
export const notice = '> REVIEW ONLY. IMPLEMENTATION NOT AUTHORIZED. PRODUCTION WRITE NOT AUTHORIZED. DEPLOYMENT NOT AUTHORIZED. MIGRATION NOT AUTHORIZED.\n\n'

export async function readJson(target) { return JSON.parse(await readFile(target, 'utf8')) }
export async function sha256(target) { return createHash('sha256').update(await readFile(target)).digest('hex') }
export function jsonSha(value) { return createHash('sha256').update(JSON.stringify(value)).digest('hex') }
export function table(rows, columns) {
  const clean = value => String(value ?? 'NOT_FOUND').replaceAll('|', '\\|').replaceAll('\n', ' ')
  return `| ${columns.join(' | ')} |\n| ${columns.map(() => '---').join(' | ')} |\n${rows.map(row => `| ${columns.map(column => clean(row[column])).join(' | ')} |`).join('\n')}\n`
}
export function bullets(values) { return values.map(value => `- ${value}`).join('\n') }

export async function loadReviewSources() {
  const review = await readJson(reviewPath)
  const frozen = {}
  for (const [key, pin] of Object.entries(review.frozenSources)) {
    const target = path.join(root, ...pin.path.split('/'))
    frozen[key] = { ...pin, target, actualSha256: await sha256(target) }
  }
  const manifest = await readJson(path.join(root, 'docs', 'actorlogy', 'spec-manifest.json'))
  const manifestFiles = []
  for (const entry of manifest.document_registry) {
    const isAbsolute = path.isAbsolute(entry.path)
    const target = isAbsolute ? entry.path : path.join(root, ...entry.path.split('/'))
    let actualSha256 = 'NOT_FOUND'
    try { actualSha256 = await sha256(target) } catch {}
    manifestFiles.push({ entry, isAbsolute, actualSha256 })
  }
  return { review, frozen, manifest, manifestFiles }
}

function runtimeDiff(review) {
  const paths = [
    'src/routes', 'src/components', 'src/services', 'src/api', 'src/stores', 'src/firebase', 'src/contracts', 'src/questionnaires', 'src/measurement', 'src/utils',
    'functions/src', 'firestore.rules', 'storage.rules', 'firebase.json', '.firebaserc',
    'shared/measurement-registry', 'shared/runtime-data-contract', 'shared/questionnaire-definition',
    'shared/runtime-read-adapter', 'shared/shadow-compatibility', 'shared/write-migration-design'
  ]
  try {
    execFileSync('git', ['diff', '--quiet', review.metadata.baselineCommit, '--', ...paths], { cwd: root, stdio: 'ignore' })
    return false
  } catch { return true }
}

const evidence = [
  ['src/services/checkinSubmission.ts', 'export async function submitDailyCheck'],
  ['src/api/apiClient.ts', 'export const apiClient = async'],
  ['functions/src/index.ts', 'app.use(meRouter)'],
  ['functions/src/middleware.ts', 'admin.auth().verifyIdToken(token)'],
  ['functions/src/routes/me.ts', "meRouter.post('/me/daily-check'"],
  ['functions/src/routes/me.ts', 'requesterProfile.productionIds.includes(requestedProductionId)'],
  ['functions/src/routes/me.ts', 'validateRequiredServiceConsent'],
  ['functions/src/routes/me.ts', 'normalizeDailyAnswers(req.body.answers || {})'],
  ['functions/src/routes/me.ts', 'db().runTransaction'],
  ['functions/src/routes/me.ts', 'tx.create(checkinRef'],
  ['functions/src/routes/me.ts', 'FieldValue.serverTimestamp()']
]

export async function validateReview({ review, frozen, manifest, manifestFiles }) {
  const errors = []
  const m = review.metadata
  if (m.reviewId !== 'AWPIR-001' || m.reviewVersion !== 'AWPIR-0.1-DRAFT' || m.writeMigrationDesign !== 'AWMD-0.1-DRAFT' || m.status !== 'IMPLEMENTATION_AUTHORIZATION_REVIEW') errors.push('REVIEW_METADATA_INVALID')
  for (const flag of ['implementationAuthorized','runtimeWriteAuthorized','rulesChangeAuthorized','emulatorWriteAuthorized','productionWriteAuthorized','deploymentAuthorized','migrationAuthorized','backfillAuthorized','productionDataAccessAuthorized']) if (m[flag] !== false) errors.push(`AUTHORITY_FLAG_TRUE:${flag}`)
  for (const [key, pin] of Object.entries(frozen)) if (pin.sha256 !== pin.actualSha256) errors.push(`FROZEN_PIN_DRIFT:${key}`)
  if (jsonSha(manifest.implementation_allowlist) !== 'dc701c7276711c039313bff23ca948ac0230186c312d72e8927a913421aa92c5') errors.push('PRODUCTION_IMPLEMENTATION_ALLOWLIST_DRIFT')
  const ids = new Set(), paths = new Set()
  for (const { entry, isAbsolute, actualSha256 } of manifestFiles) {
    if (ids.has(entry.document_id)) errors.push(`MANIFEST_DUPLICATE_ID:${entry.document_id}`); ids.add(entry.document_id)
    if (paths.has(entry.path)) errors.push(`MANIFEST_DUPLICATE_PATH:${entry.path}`); paths.add(entry.path)
    if (isAbsolute) errors.push(`MANIFEST_ABSOLUTE_PATH:${entry.path}`)
    if (actualSha256 === 'NOT_FOUND') errors.push(`MANIFEST_FILE_NOT_FOUND:${entry.path}`)
    else if (actualSha256 !== String(entry.sha256).toLowerCase()) errors.push(`MANIFEST_SHA_MISMATCH:${entry.path}`)
  }
  for (const required of ['REVIEW ONLY','IMPLEMENTATION NOT AUTHORIZED','PRODUCTION WRITE NOT AUTHORIZED','DEPLOYMENT NOT AUTHORIZED','MIGRATION NOT AUTHORIZED']) if (!review.requiredNotices.includes(required)) errors.push(`NOTICE_MISSING:${required}`)
  if (review.existingWritePath.length !== 12 || review.existingWritePath.some((row, index) => row.order !== index + 1 || !row.filePath || !row.symbol || !row.responsibility || !row.inputType || !row.outputType || !row.authority || !row.sideEffect || !row.testCoverage)) errors.push('EXACT_WRITE_PATH_INVENTORY_INVALID')
  // The retired form is evidence for this historical review. The runtime-drift check still applies.
  const legacyForm = 'src/routes/me/checkin.tsx'
  try {
    const source = execFileSync('git', ['show', `${m.baselineCommit}:${legacyForm}`], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
    if (!source.includes('const completeCheckin = async')) errors.push(`SOURCE_SYMBOL_NOT_FOUND:${legacyForm}#const completeCheckin = async`)
  } catch {
    errors.push(`BASELINE_SOURCE_NOT_FOUND:${legacyForm}`)
  }
  for (const [relative, symbol] of evidence) if (!(await readFile(path.join(root, ...relative.split('/')), 'utf8')).includes(symbol)) errors.push(`SOURCE_SYMBOL_NOT_FOUND:${relative}#${symbol}`)
  if (review.exactEntryPoint.serviceLayer !== 'NOT_FOUND' || review.exactEntryPoint.firestoreDataInspectionPerformed !== false) errors.push('ENTRY_POINT_REVIEW_INVALID')
  const boundaryStatus = new Set(['IMPLEMENTED','PARTIAL','NOT_IMPLEMENTED','NOT_APPLICABLE'])
  if (review.securityBoundaries.length !== 9 || review.securityBoundaries.some(row => !boundaryStatus.has(row.status))) errors.push('SECURITY_BOUNDARY_INVALID')
  if (review.canonicalIdempotencyGap.map(row => row.element).join('|') !== 'authenticatedActorId|verifiedProjectId|productionDayKey|questionnaireVersion|idempotencyKey') errors.push('CANONICAL_IDEMPOTENCY_SCOPE_INVALID')
  const gates = Object.fromEntries(review.featureGates.map(gate => [gate.name, gate]))
  for (const gate of ['canonicalWriteEnabled','dualWriteEnabled','canonicalReadEnabled','productionCanonicalWriteEnabled']) if (!gates[gate] || gates[gate].default !== false || gates[gate].clientMutable !== false) errors.push(`FEATURE_GATE_INVALID:${gate}`)
  if (review.bodyRegionGate.approvedRegionCodeCount !== 0 || review.bodyRegionGate.bodyRegionAnsweredWrite !== false || review.bodyRegionGate.otherCanonicalQuestionImplementationBlocked !== false) errors.push('BODY_REGION_GATE_INVALID')
  if (review.supportImplementationDecision.decision !== 'DEFER_TO_SEPARATE_IMPLEMENTATION') errors.push('SUPPORT_DECISION_INVALID')
  if (review.firestoreCandidateDesign.rulesDecision !== 'RULES_CHANGE_REQUIRED' || review.rulesImpact.changedInThisReview !== false) errors.push('RULES_DECISION_INVALID')
  const allowlistKeys = ['allowedFiles','allowedNewFiles','allowedFunctions','allowedTestFiles','allowedRulesFiles','prohibitedFiles','runtimeFeatureDefault','firebaseEnvironment','dataPolicy']
  if (allowlistKeys.some(key => !(key in review.implementationAllowlistCandidate)) || review.implementationAllowlistCandidate.manifestImplementationAllowlistModified !== false) errors.push('ALLOWLIST_CANDIDATE_INCOMPLETE')
  if (review.threatScenarios.length < 20 || review.threatScenarios.some(t => !t.threatId || !t.attackSurface || !t.expectedDefense || !t.currentDefense || !t.implementationRequirement || !t.testRequirement)) errors.push('THREAT_REVIEW_INCOMPLETE')
  if (review.emulatorTestPlan.length < 20 || review.e2eTestPlan.length < 10) errors.push('TEST_PLAN_INCOMPLETE')
  if (runtimeDiff(review)) errors.push('FROZEN_OR_RUNTIME_DIFF_DETECTED')
  if (review.finalGate.productionWriteAuthorization !== 'NOT ACTIVE' || review.finalGate.migrationAuthorization !== 'NOT ACTIVE') errors.push('FINAL_AUTHORITY_INVALID')
  return [...new Set(errors)]
}
