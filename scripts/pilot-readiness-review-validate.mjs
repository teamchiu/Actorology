import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const acceptance = 'e9c190d60023148526ae4df501df2ed589193185'
const implementation = 'defee8895f7f0d65589a1acec0e2587b3d57fa94'
const sourcePath = 'shared/pilot-readiness-review/pilot-readiness-review.v0.1.json'
const source = JSON.parse(await readFile(path.join(root, sourcePath), 'utf8'))
const dependencies = JSON.parse(await readFile(path.join(root, 'artifacts', 'pilot-readiness-review', 'dependency-advisory-evidence.json'), 'utf8'))
const manifest = JSON.parse(await readFile(path.join(root, 'docs', 'actorlogy', 'spec-manifest.json'), 'utf8'))
const baselineManifest = JSON.parse(execFileSync('git', ['show', `${acceptance}:docs/actorlogy/spec-manifest.json`], { cwd: root, encoding: 'utf8' }))
const git = args => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
const normalize = value => value.split(/\r?\n/).filter(Boolean).map(item => item.replaceAll('\\', '/')).sort()
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const checks = []
const check = (id, passed, detail = '') => checks.push({ id, passed, detail })

check('REVIEW_ID', source.reviewId === 'APRR-001', source.reviewId)
check('REVIEW_VERSION', source.reviewVersion === 'APRR-0.1-DRAFT', source.reviewVersion)
check('REVIEW_STATUS', source.status === 'PILOT_READINESS_GAP_CLOSURE_REVIEW', source.status)
check('IMPLEMENTATION_BASELINE', source.baselines.step2IImplementation === implementation, source.baselines.step2IImplementation)
check('ACCEPTANCE_BASELINE', source.baselines.step2IAcceptance === acceptance, source.baselines.step2IAcceptance)
check('BRANCH', git(['branch', '--show-current']) === 'review/step2j-pilot-readiness-v0.1', git(['branch', '--show-current']))
check('BASELINES_EXIST', git(['rev-parse', implementation]) === implementation && git(['rev-parse', acceptance]) === acceptance, `${implementation},${acceptance}`)
try {
  execFileSync('git', ['merge-base', '--is-ancestor', acceptance, 'HEAD'], { cwd: root })
  check('ACCEPTANCE_IS_ANCESTOR', true, acceptance)
} catch {
  check('ACCEPTANCE_IS_ANCESTOR', false, acceptance)
}

const expectedGaps = ['PILOT-GAP-001', 'PILOT-GAP-002', 'PILOT-GAP-003', 'PILOT-GAP-004', 'PILOT-GAP-005', 'PILOT-GAP-006', 'PILOT-GAP-007']
check('SEVEN_GAPS', source.gaps.length === 7 && JSON.stringify(source.gaps.map(gap => gap.gapId)) === JSON.stringify(expectedGaps), source.gaps.map(gap => gap.gapId).join(','))
for (const gap of source.gaps) {
  for (const field of ['status', 'decision', 'evidence', 'implementationNeeded', 'testNeeded', 'productOwnerInputNeeded', 'pilotBlocking']) {
    check(`${gap.gapId}:${field}`, Object.hasOwn(gap, field), String(gap[field]))
  }
}
check('PILOT_ENVELOPE', source.pilotEnvelope.projectCount === 1 && source.pilotEnvelope.maximumAuthorizedUsers === 20 && source.pilotEnvelope.client === 'WEB_PWA_ONLY' && source.pilotEnvelope.automaticExpansion === false, JSON.stringify(source.pilotEnvelope))
check('PROJECT_UNRESOLVED', source.firebasePilotProject.actualProjectId === 'PRODUCT_OWNER_DECISION_REQUIRED', source.firebasePilotProject.actualProjectId)
check('DEDICATED_PROJECT_REQUIRED', source.firebasePilotProject.dedicatedProjectRequired === true && source.firebasePilotProject.developmentOrEmulatorReuseAllowed === false, JSON.stringify(source.firebasePilotProject))
const expectedChecklist = ['projectId', 'projectNumber', 'webAppId', 'hosting', 'functionsRegion', 'firestore', 'authentication', 'appCheckRegistration', 'appCheckTokenVerifierIam', 'allowedDomains', 'serviceAccounts', 'environmentMarkers']
check('PROJECT_CHECKLIST', JSON.stringify(source.firebasePilotProject.configurationChecklist) === JSON.stringify(expectedChecklist), source.firebasePilotProject.configurationChecklist.join(','))

for (const [name, value] of Object.entries(source.authorization)) check(`AUTHORITY_FALSE:${name}`, value === false, String(value))
check('DIRECT_READ_OFF', source.deniedAndDeferredSurfaces.canonicalDirectRead === 'OFF', source.deniedAndDeferredSurfaces.canonicalDirectRead)
check('RAW_READ_DENY', source.deniedAndDeferredSurfaces.productionRawRead === 'DENY', source.deniedAndDeferredSurfaces.productionRawRead)
check('BODY_BLOCKED', source.deniedAndDeferredSurfaces.bodyAnswered === 'BLOCKED', source.deniedAndDeferredSurfaces.bodyAnswered)
check('SUPPORT_DEFERRED', source.deniedAndDeferredSurfaces.support === 'DEFERRED', source.deniedAndDeferredSurfaces.support)

check('REPLAY_POLICY', source.appCheck.sameConsumedTokenResult === 'APP_CHECK_REPLAY_REJECT' && source.appCheck.implementationNow === false, JSON.stringify(source.appCheck))
check('IDEMPOTENCY_SAME', source.replayIdempotency.freshTokenSameKeySamePayload === 'SAME_LOGICAL_SUBMISSION', source.replayIdempotency.freshTokenSameKeySamePayload)
check('IDEMPOTENCY_CONFLICT', source.replayIdempotency.freshTokenSameKeyMutatedPayload === 'IDEMPOTENCY_CONFLICT', source.replayIdempotency.freshTokenSameKeyMutatedPayload)
check('HOSTED_REQUIRED_CASES', JSON.stringify(source.appCheck.hostedE2E.requiredCases) === JSON.stringify(['A_VALID_APP_CHECK', 'B_MISSING_APP_CHECK', 'C_INVALID_APP_CHECK']), source.appCheck.hostedE2E.requiredCases.join(','))
check('HOSTED_PASS_REQUIRED', source.appCheck.hostedE2E.passEvidenceRequiredBeforePilot === true, String(source.appCheck.hostedE2E.passEvidenceRequiredBeforePilot))

check('RETENTION_DECISION', source.retention.actorLevelOperationalDailyCheckRaw.period === 'PROJECT_ACTIVE_DURATION_PLUS_90_DAYS' && source.retention.actorLevelOperationalDailyCheckRaw.expiryAction === 'DELETE_OR_DEIDENTIFY_REQUIRED' && source.retention.implementationNow === false, JSON.stringify(source.retention.actorLevelOperationalDailyCheckRaw))
const expectedCritical = ['PRIVACY_BOUNDARY_VIOLATION', 'UNAUTHORIZED_READ_ACCEPTED', 'UNAUTHORIZED_WRITE_ACCEPTED', 'PRODUCTION_ENVIRONMENT_ESCAPE', 'PROJECT_ISOLATION_BYPASS', 'AUTHORITY_BYPASS', 'APP_CHECK_BYPASS', 'CANONICAL_LEGACY_UNEXPLAINED_DATA_LOSS']
check('ALERT_POLICY', source.securityAlertPolicy.immediateEscalationCount === 1 && JSON.stringify(source.securityAlertPolicy.criticalEvents) === JSON.stringify(expectedCritical), source.securityAlertPolicy.criticalEvents.join(','))
check('NO_INVENTED_THRESHOLD', source.securityAlertPolicy.appCheckRejectionRate === 'MONITOR_ONLY_UNTIL_BASELINE' && source.securityAlertPolicy.appCheckLatency === 'MONITOR_ONLY_UNTIL_BASELINE' && source.securityAlertPolicy.inventedQuantitativeThresholds === false, JSON.stringify(source.securityAlertPolicy))
check('PROVIDER_DECISION', source.recaptchaProviderDecision.decision === 'KEEP_V3_FOR_INITIAL_PILOT_CANDIDATE' && source.recaptchaProviderDecision.migrationImplementationNow === false, source.recaptchaProviderDecision.decision)
check('ROLLBACK_OWNERS', source.rollbackOwnership.detection === 'SYSTEM_OPERATOR' && source.rollbackOwnership.technicalGateOff === 'SYSTEM_OPERATOR' && source.rollbackOwnership.reconciliationReview === 'TEAM_CHIU_LEAD' && source.rollbackOwnership.operationalReview === 'TEAM_CHIU_LEAD' && source.rollbackOwnership.restartAndPilotDecision === 'PRODUCT_OWNER' && source.rollbackOwnership.automaticDestructiveRollback === false, JSON.stringify(source.rollbackOwnership))
check('NEXT_STEP', source.pilotEntry.authorized === false && source.pilotEntry.nextStepEligibility === 'ELIGIBLE_FOR_PILOT_READINESS_IMPLEMENTATION_AUTHORIZATION_REVIEW', source.pilotEntry.nextStepEligibility)

const advisoryFields = ['package', 'severity', 'directOrTransitive', 'runtimeOrDev', 'affectedVersion', 'fixedVersion', 'pilotPathReachability', 'exploitPrecondition', 'recommendedDisposition']
const allAdvisories = [...dependencies.root.advisories, ...dependencies.functions.advisories]
check('DEPENDENCY_REVIEW_PRESENT', allAdvisories.length > 0 && advisoryFields.every(field => allAdvisories.every(item => Object.hasOwn(item, field))), `${allAdvisories.length} advisory records`)
check('DEPENDENCY_NO_MUTATION', dependencies.mutation === 'NONE_NO_FIX_NO_UPGRADE', dependencies.mutation)
check('DEPENDENCY_REACHABLE_GATE', dependencies.pilotGate.criticalOrHighReachableRuntimeCount === 0 && dependencies.pilotGate.highNonReachableRuntimeAdvisoryCount >= 2, JSON.stringify(dependencies.pilotGate))
check('REACT_ROUTER_REACHABILITY', dependencies.reachabilityEvidence.reactRouter === 'BROWSER_ROUTER_ONLY_NO_RSC_ACTION_PATH_FOUND', dependencies.reachabilityEvidence.reactRouter)
check('FAST_XML_REACHABILITY', dependencies.reachabilityEvidence.fastXmlParser === 'NO_STORAGE_IMPORT_OR_BUCKET_USE_FOUND', dependencies.reachabilityEvidence.fastXmlParser)

const expectedDocs = ['PILOT_READINESS_OVERVIEW.md', 'PILOT_GAP_REGISTER.md', 'DEDICATED_FIREBASE_PROJECT_REQUIREMENTS.md', 'HOSTED_APP_CHECK_E2E_PLAN.md', 'APP_CHECK_REPLAY_POLICY.md', 'REPLAY_IDEMPOTENCY_INTERACTION.md', 'RETENTION_POLICY.md', 'RETENTION_IMPLEMENTATION_PLAN.md', 'SECURITY_ALERT_POLICY.md', 'PILOT_SIZE_POLICY.md', 'DEPENDENCY_ADVISORY_REVIEW.md', 'RECAPTCHA_PROVIDER_DECISION.md', 'ROLLBACK_OWNERSHIP.md', 'PILOT_ENTRY_PRECONDITIONS.md', 'STEP-2J-LIMITATIONS.md']
for (const name of expectedDocs) {
  try {
    const value = await readFile(path.join(root, 'docs', 'actorlogy', 'pilot-readiness-review', name), 'utf8')
    check(`DOC:${name}`, value.includes('PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE') && value.includes('DEPLOYMENT AUTHORIZATION = NOT ACTIVE'), `${value.length} bytes`)
  } catch {
    check(`DOC:${name}`, false, 'missing')
  }
}

const frozenGroups = {
  RUNTIME: ['functions/src'],
  RULES_FIREBASE: ['firestore.rules', 'storage.rules', 'firebase.json', '.firebaserc'],
  UI: ['src'],
  EXISTING_TESTS_AND_PACKAGES: ['tests', 'package.json', 'package-lock.json', 'functions/package.json', 'functions/package-lock.json', 'playwright.preprod.config.ts'],
}
for (const [name, paths] of Object.entries(frozenGroups)) {
  const tracked = normalize(git(['diff', '--name-only', acceptance, '--', ...paths]))
  const untracked = normalize(git(['ls-files', '--others', '--exclude-standard', '--', ...paths]))
  check(`${name}_DIFF_ZERO`, tracked.length === 0 && untracked.length === 0, [...tracked, ...untracked].join(',') || '0')
}
const existingScriptDiff = normalize(git(['diff', '--name-only', acceptance, '--', 'scripts'])).filter(item => !item.startsWith('scripts/pilot-readiness-'))
check('EXISTING_VALIDATOR_DIFF_ZERO', existingScriptDiff.length === 0, existingScriptDiff.join(',') || '0')
check('PRODUCTION_IMPLEMENTATION_ALLOWLIST_UNCHANGED', JSON.stringify(manifest.implementation_allowlist) === JSON.stringify(baselineManifest.implementation_allowlist), 'exact JSON equality')

const registryIds = manifest.document_registry.map(entry => entry.document_id)
const registryPaths = manifest.document_registry.map(entry => entry.path)
check('MANIFEST_IDS_UNIQUE', new Set(registryIds).size === registryIds.length, `${registryIds.length}`)
check('MANIFEST_PATHS_UNIQUE', new Set(registryPaths).size === registryPaths.length, `${registryPaths.length}`)
for (const entry of manifest.document_registry) {
  try {
    const bytes = await readFile(path.join(root, ...entry.path.split('/')))
    check(`MANIFEST:${entry.document_id}`, sha(bytes) === entry.sha256, entry.path)
  } catch {
    check(`MANIFEST:${entry.document_id}`, false, entry.path)
  }
}
const requiredManifestPaths = [
  'AGENTS.override.md', 'docs/actorlogy/CODEX_HANDOFF.md', 'docs/actorlogy/HUMAN-APPROVAL-023_v1.0.0_Step-2J-Pilot-Readiness-Gap-Closure-Review.md', sourcePath,
  ...expectedDocs.map(name => `docs/actorlogy/pilot-readiness-review/${name}`),
  'artifacts/pilot-readiness-review/dependency-advisory-evidence.json',
  'artifacts/pilot-readiness-review/pilot-readiness-review.aprr-0.1-draft.json',
  'scripts/pilot-readiness-dependency-audit.mjs',
  'scripts/pilot-readiness-review-report.mjs',
  'scripts/pilot-readiness-review-validate.mjs',
]
check('STEP2J_MANIFEST_COVERAGE', requiredManifestPaths.every(item => registryPaths.includes(item)), requiredManifestPaths.filter(item => !registryPaths.includes(item)).join(',') || 'complete')

const approval = await readFile(path.join(root, 'docs', 'actorlogy', 'HUMAN-APPROVAL-023_v1.0.0_Step-2J-Pilot-Readiness-Gap-Closure-Review.md'), 'utf8')
const override = await readFile(path.join(root, 'AGENTS.override.md'), 'utf8')
const handoff = await readFile(path.join(root, 'docs', 'actorlogy', 'CODEX_HANDOFF.md'), 'utf8')
check('HUMAN_APPROVAL_023', approval.includes('**상태:** ACTIVE') && approval.includes('**상태:** APPROVED'), 'active and approved')
check('OVERRIDE_MARKER', override.includes('ACTORLOGY_STEP_2J_PILOT_READINESS_REVIEW_OVERRIDE'), 'present')
check('HANDOFF_MARKER', handoff.includes('ACTORLOGY_STEP_2J_PILOT_READINESS_REVIEW_HANDOFF'), 'present')

for (const item of checks) console.log(`${item.passed ? 'PASS' : 'FAIL'}: ${item.id}${item.detail ? ` — ${item.detail}` : ''}`)
const failures = checks.filter(item => !item.passed)
console.log(`Step 2J validator ${failures.length ? 'FAIL' : 'PASS'} (${checks.length - failures.length} PASS, ${failures.length} FAIL)`)
if (failures.length) process.exit(1)
