import { createHash } from 'node:crypto'
import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const sourcePath = 'shared/firebase-pilot-external-change-review/firebase-pilot-external-change-review.v0.1.json'
export const docsDirectory = 'docs/actorlogy/firebase-pilot-external-change-review'
export const artifactDirectory = 'artifacts/firebase-pilot-external-change-review'
export const expectedDocs = [
  'EXTERNAL_CHANGE_REVIEW_OVERVIEW.md',
  'EXTERNAL_CHANGE_GATE_MODEL.md',
  'PILOT_PROJECT_IDENTITY_REQUIREMENTS.md',
  'REGION_LOCATION_DECISION.md',
  'FIREBASE_RESOURCE_MATRIX.md',
  'GEN2_SERVICE_ACCOUNT_REVIEW.md',
  'APP_CHECK_IAM_CHANGE_SCOPE.md',
  'APP_CHECK_EXTERNAL_CONFIGURATION_SCOPE.md',
  'HOSTED_E2E_01_07_PLAN.md',
  'WRONG_PROJECT_TOKEN_TEST.md',
  'HOSTED_DEPLOYMENT_BOUNDARY.md',
  'ENDED_AT_AUTHORITY_REVIEW.md',
  'RETENTION_DISPOSITION_MATRIX.md',
  'RETENTION_EXTERNAL_OPERATION_PLAN.md',
  'SECURITY_MONITORING_EXTERNAL_SCOPE.md',
  'RECONCILIATION_OWNERSHIP.md',
  'DEPENDENCY_SECURITY_GATE.md',
  'LEGACY_IDEMPOTENCY_PILOT_DECISION.md',
  'SECRETS_CONFIGURATION_CLASSIFICATION.md',
  'EXTERNAL_CHANGE_ORDERING.md',
  'EXTERNAL_CHANGE_MATRIX.md',
  'EXTERNAL_CHANGE_ALLOWLIST_CANDIDATE.md',
  'STOP_ROLLBACK_MATRIX.md',
  'PILOT_EXTERNAL_PRECONDITIONS.md',
  'STEP-2M-LIMITATIONS.md',
]

export const relativePath = (...parts) => path.join(root, ...parts)
export const readJson = async relative => JSON.parse(await readFile(relativePath(...relative.split('/')), 'utf8'))
export const loadReview = () => readJson(sourcePath)
export const sha256Bytes = bytes => createHash('sha256').update(bytes).digest('hex')
export const sha256File = async relative => sha256Bytes(await readFile(relativePath(...relative.split('/'))))
export const scalar = value => Array.isArray(value) ? value.join('; ') : value && typeof value === 'object' ? JSON.stringify(value) : String(value ?? '')
export const table = (rows, columns) => {
  const safe = value => scalar(value).replaceAll('|', '\\|').replaceAll('\n', ' ')
  return `| ${columns.join(' | ')} |\n| ${columns.map(() => '---').join(' | ')} |\n${rows.map(row => `| ${columns.map(column => safe(row[column])).join(' | ')} |`).join('\n')}\n`
}
export const bullets = values => values.map(value => `- ${scalar(value)}`).join('\n')
export const document = (review, title, body) => `# ${title}\n\n` +
  `AFECR-001 / AFECR-0.1-DRAFT / parent APRIR-0.1-DRAFT\n\n` +
  `Correction authority: HUMAN-APPROVAL-028 / baseline ${review.baselines.blockedStep2M}\n\n` +
  `Status: **${review.status}**\n\n` +
  `Review date: ${review.reviewDate}\n\n` +
  `> REVIEW ONLY. This document authorizes no Firebase/GCP access or mutation, IAM change, Hosted E2E, deployment, Production Write/Pilot, retention execution, or real token/data access.\n\n${body.trim()}\n`

export async function git(args) {
  const { stdout } = await execFileAsync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 })
  return stdout.replaceAll('\r\n', '\n').trim()
}

const expectedEventTypes = [
  'PRIVACY_BOUNDARY_VIOLATION', 'UNAUTHORIZED_READ_ACCEPTED', 'UNAUTHORIZED_WRITE_ACCEPTED',
  'PRODUCTION_ENVIRONMENT_ESCAPE', 'PROJECT_ISOLATION_BYPASS', 'AUTHORITY_BYPASS',
  'APP_CHECK_BYPASS', 'CANONICAL_LEGACY_UNEXPLAINED_DATA_LOSS',
]
const expectedRetentionClasses = [
  'RAW_DAILY_CHECK', 'CONSENT_EVIDENCE', 'SECURITY_AUDIT_EVIDENCE', 'LEGAL_CONTRACT_EVIDENCE',
  'DEIDENTIFIED_AGGREGATE', 'FINAL_REPORT_ARTIFACT', 'UNKNOWN',
]
const frozenHashes = {
  'shared/pilot-readiness-implementation-review/pilot-readiness-implementation-review.v0.1.json': '4615e6a713cb5d3333529fc7cbc01a969d0e49332d062983723badec5d4a6fa1',
  'shared/pilot-readiness-review/pilot-readiness-review.v0.1.json': 'b39157282bf3bd0d1cf24fc4f834fe78c4981bb0affce772aa8f1ee414a1f1a5',
  'shared/measurement-registry/master-registry.json': 'e6746dc3530a8d13574f1b5a98c893de08618cf3577d077b774e55a79501cbfa',
  'shared/runtime-data-contract/canonical-runtime-data-contract.v0.1.schema.json': '89d265207b695bc042feab43fc60bdac43ce855d7ff1dd94a2dae742e969d581',
  'shared/questionnaire-definition/questionnaire-definition.v0.1.json': '7836cfd27c6a6674acb18dc19e98b44d15b2f31ee196e020c9a78c6717751193',
  'shared/runtime-read-adapter/runtime-read-adapter.v0.1.json': '585e750eb0182f9950770bc8bdf57c9e0615430bbc0a0afd9a6be9b0e4abbdd8',
  'shared/shadow-compatibility/shadow-compatibility.v0.1.json': 'b1cb77ad91a09a08592a53c6e71bcf91eb1729fc6b095c212e4deeff8dc0684a',
  'shared/write-migration-design/write-migration-design.v0.1.json': 'bdcf4b3b1423446674754c3639031a19496265315f14f457bf2f374fe9601b9c',
  'firestore.rules': '5e25e32fc7e630b5dee9cd3fa341eb6e11b8391dce43e20b05256c31eb900f79',
  'storage.rules': '6b50529bde3379059807d91b7ec7751f75d07107c868233f4befb8e0624a5eba',
  'firebase.json': 'f7fbe8a45707205ac10b9d1c42c908c8dac79ada57c2f36715a3ff9edac32db6',
  'package-lock.json': '41b825a91a03785774b5bfa8d9ac6b4a15c7407f7607de2c4b03c9817ee36350',
  'functions/package-lock.json': '96d5b3d20ab69c9e39e9746d0569a518b5ec9d9cb87914f1defd90b92e7162ab',
}

export async function validateReview(review) {
  const errors = []
  const check = (condition, code) => { if (!condition) errors.push(code) }
  check(review.reviewId === 'AFECR-001' && review.reviewVersion === 'AFECR-0.1-DRAFT' && review.parentReview === 'APRIR-0.1-DRAFT' && review.status === 'FIREBASE_PILOT_EXTERNAL_CHANGE_AUTHORIZATION_REVIEW', 'IDENTITY')
  check(review.baselines.step2LImplementation === '74cf9aead241a9315bd72df1c91df334491b1c06', 'STEP2L_IMPLEMENTATION_BASELINE')
  check(review.baselines.step2LAcceptance === '0fec12a33177ab1f5d2e8070b5b88f8a277b7e8d', 'STEP2L_ACCEPTANCE_BASELINE')
  check(review.baselines.blockedStep2M === '14a1e5cb64e0c63b96214ddd14041920f5b82d7e' && review.branch === 'fix/step2m-external-gate-decomposition-v0.1', 'STEP2M_CORRECTION_BASELINE_OR_BRANCH')
  check(review.correction.authority === 'HUMAN-APPROVAL-028' && review.correction.mode === 'REVIEW_GOVERNANCE_CORRECTION_ONLY' && review.correction.securityRequirementsRelaxed === false, 'CORRECTION_AUTHORITY_BOUNDARY')
  check(Object.values(review.authorization).every(value => value === false), 'AUTHORITY_FLAGS_NOT_ALL_FALSE')
  check(Object.values(review.reviewBoundary).filter(value => typeof value === 'number').every(value => value === 0), 'CLOUD_ZERO_PROOF')
  check(review.officialFirebaseEvidence.length >= 5 && review.officialFirebaseEvidence.every(item => item.url.startsWith('https://firebase.google.com/') && item.verifiedOn === '2026-09-01'), 'OFFICIAL_FIREBASE_EVIDENCE')
  check(review.projectIdentity.pilotProjectId === 'UNRESOLVED' && review.projectIdentity.pilotProjectNumber === 'UNRESOLVED' && review.projectIdentity.candidateAvailability === 'UNVERIFIED', 'PROJECT_IDENTITY_MUST_REMAIN_UNRESOLVED')
  check(review.projectIdentity.gateARequirement === 'PRODUCT_OWNER_EXACT_PROJECT_ID_INPUT' && review.projectIdentity.idConflictAction === 'STOP_NO_ALTERNATE_ID_AUTOMATICALLY_SELECTED' && review.projectIdentity.automaticProjectSelectionAllowed === false && review.projectIdentity.automaticProjectGuessingAllowed === false, 'PROJECT_ID_REQUIRED_BEFORE_GATE_A')
  check(review.regionLocation.functionsRegion === 'asia-northeast3' && review.regionLocation.firestoreRepositoryLocation === 'asia-northeast3', 'REGION_LOCATION')
  check(review.serviceAccount.explicitServiceAccountConfigured === false && review.serviceAccount.expectedPrincipalTemplate === '${PROJECT_NUMBER}-compute@developer.gserviceaccount.com' && review.serviceAccount.earliestBlockingGate === 'GATE_C' && review.serviceAccount.doesNotBlock.includes('GATE_A'), 'GEN2_PRINCIPAL_GATE_C')
  check(review.serviceAccount.exactRoleCandidate === 'roles/firebaseappcheck.tokenVerifier' && review.serviceAccount.exactPermission === 'firebaseappcheck.appCheckTokens.verify' && review.serviceAccount.mutationNow === false, 'APP_CHECK_IAM')
  check(JSON.stringify(review.externalChangeMatrix.map(item => item.id)) === JSON.stringify(Array.from({ length: 11 }, (_, index) => `EXT-${String(index + 1).padStart(3, '0')}`)), 'EXT_001_011')
  check(review.externalChangeMatrix.every(item => item.authority === 'NOT_ACTIVE' && item.operator && item.validation && item.rollback && Array.isArray(item.preconditions)), 'EXTERNAL_MATRIX_COMPLETENESS')
  const expectedGates = Array.from('ABCDEFG', letter => `GATE_${letter}`)
  check(JSON.stringify(review.externalChangeGates.map(item => item.id)) === JSON.stringify(expectedGates), 'GATE_A_G_EXIST')
  check(review.externalChangeGates.every(item => Array.isArray(item.prerequisites) && item.prerequisites.length > 0 && item.eligible === false && item.currentStatus.startsWith('BLOCKED_')), 'EACH_GATE_PREREQUISITES_AND_STATUS')
  check(JSON.stringify(Object.keys(review.gateEligibility)) === JSON.stringify(expectedGates.map(gate => `${gate}_ELIGIBLE`)) && Object.values(review.gateEligibility).every(value => value === false), 'GATE_A_G_ELIGIBILITY_FALSE')
  check(review.blockers.every(item => expectedGates.includes(item.earliestBlockingGate)), 'EACH_BLOCKER_EARLIEST_GATE')
  const blocker = id => review.blockers.find(item => item.id === id)
  check(blocker('AFECR-BLOCK-004')?.earliestBlockingGate === 'GATE_C', 'GEN2_PRINCIPAL_EARLIEST_GATE_C')
  check(blocker('AFECR-BLOCK-008')?.earliestBlockingGate === 'GATE_F' && review.endedAtAuthority.earliestBlockingGate === 'GATE_F' && review.endedAtAuthority.doesNotBlock.includes('GATE_A'), 'ENDED_AT_EARLIEST_REAL_PILOT_GATE_F')
  check(blocker('AFECR-BLOCK-006')?.earliestBlockingGate === 'GATE_F' && review.legacyIdempotency.requiredBeforeGate === 'GATE_F' && review.legacyIdempotency.recommendation === 'EXPLICIT_LEGACY_BUSINESS_IDEMPOTENCY_REQUIRED_BEFORE_PILOT', 'LEGACY_IDEMPOTENCY_REQUIRED_BEFORE_GATE_F')
  check(blocker('AFECR-BLOCK-005')?.earliestBlockingGate === 'GATE_D' && review.dependencySecurity.earliestBlockingGate === 'GATE_D' && review.dependencySecurity.advisorySpecificDispositionRequired === true && review.dependencySecurity.blanketAcceptanceAllowed === false, 'DEPENDENCY_DISPOSITION_REQUIRED_BEFORE_GATE_D')
  check(JSON.stringify(review.hostedE2E.cases.map(item => item.id)) === JSON.stringify(Array.from({ length: 7 }, (_, index) => `HOSTED-${String(index + 1).padStart(2, '0')}`)), 'HOSTED_01_07')
  check(review.hostedE2E.cases[6].name.includes('wrong project') && review.hostedE2E.cases[6].name.includes('wrong app') && review.hostedE2E.actualNetworkExecutionCount === 0, 'HOSTED_07_WRONG_PROJECT_APP')
  check(review.endedAtAuthority.result === 'UNRESOLVED_BLOCKER' && review.endedAtAuthority.actualWriter === 'NONE' && review.endedAtAuthority.contractChangeNow === false, 'ENDED_AT_BLOCKER')
  check(JSON.stringify(review.retention.classes.map(item => item.recordClass)) === JSON.stringify(expectedRetentionClasses) && review.retention.executionEnabled === false && review.retention.actualDeletionCount === 0, 'RETENTION_COMPLETENESS')
  check(JSON.stringify(review.securityMonitoring.events.map(item => item.event)) === JSON.stringify(expectedEventTypes) && review.securityMonitoring.externalDeliveryNow === 0 && review.securityMonitoring.payloadPolicy.includes('NO_UID'), 'SECURITY_EVENT_MAPPING')
  check(review.dependencySecurity.rootCounts.high === 10 && review.dependencySecurity.functionsCounts.high === 1 && review.dependencySecurity.advisories.length === 12, 'DEPENDENCY_COUNTS')
  check(review.dependencySecurity.unknownHighCriticalCount === 0 && review.dependencySecurity.advisories.every(item => item.classification === 'NON_REACHABLE_WITH_EVIDENCE' && item.installed && item.fixed && item.evidence) && review.dependencySecurity.securityAcceptanceRequiredFields.length === 8, 'ADVISORY_REACHABILITY_AND_DISPOSITION_CONTRACT')
  check(review.legacyIdempotency.recommendation === 'EXPLICIT_LEGACY_BUSINESS_IDEMPOTENCY_REQUIRED_BEFORE_PILOT' && review.legacyIdempotency.contractChangeNow === false, 'LEGACY_RECOMMENDATION')
  check(new Set(review.configClassification.map(item => item.class)).size === 5 && ['PUBLIC_CLIENT_CONFIG','SERVER_NON_SECRET_CONFIG','SERVER_SECRET','IAM_BINDING','FIREBASE_RESOURCE_IDENTITY'].every(value => review.configClassification.some(item => item.class === value)), 'CONFIG_CLASSIFICATION')
  check(JSON.stringify(review.externalExecutionGraph.map(item => item.gate)) === JSON.stringify(expectedGates) && review.externalExecutionGraph.some(item => item.phase === 'SYNTHETIC_HOSTED_DEPLOYMENT') && review.externalExecutionGraph.some(item => item.phase === 'PRODUCTION_PILOT_AUTHORIZATION'), 'GATE_EXECUTION_ORDER')
  check(review.allowlistCandidate.active === false && review.allowlistCandidate.productionImplementationAllowlistChanged === false, 'ALLOWLIST_INACTIVE')
  check(review.verification.step2MValidator === 'PASS' && review.verification.gateDecompositionValidator === 'PASS_17_REQUIRED_CHECKS' && review.verification.unit.startsWith('PASS_') && review.verification.lint === 'PASS' && review.verification.rootBuild === 'PASS' && review.verification.functionsBuild === 'PASS', 'UNIT_LINT_BUILD_RESULTS')
  check(review.verification.currentFrozenContractValidators.length === 6 && review.verification.historicalBranchScopedValidators.every(item => item.result.startsWith('NOT_APPLICABLE_')) && review.verification.historicalValidatorMutation === false, 'HISTORICAL_VALIDATOR_DISPOSITION')
  check(review.blockers.some(item => item.priority === 'P0') && review.finalGate.externalChangeReadiness === 'BLOCKED' && review.finalGate.gateDecompositionCorrection === 'PASS' && review.finalGate.reviewPackageDisposition === 'ACCEPTED_AS_BLOCKED_BASELINE' && review.finalGate.eligibility === 'ELIGIBLE FOR GATE-A PRODUCT OWNER CONFIGURATION AND PROJECT-CREATION AUTHORIZATION REVIEW' && review.finalGate.externalChangeAuthorizationReviewPass === false && review.finalGate.finalAcceptedAndFrozen === false, 'FINAL_GATE_TRUTHFULNESS')

  for (const [file, expected] of Object.entries(frozenHashes)) {
    try { check(await sha256File(file) === expected, `FROZEN_HASH:${file}`) } catch { errors.push(`FROZEN_MISSING:${file}`) }
  }

  const runtimePaths = ['src','functions/src']
  const uiPaths = ['src']
  const rulesPaths = ['firestore.rules','storage.rules']
  const firebaseConfigPaths = ['firebase.json','.firebaserc']
  const dependencyPaths = ['package.json','package-lock.json','functions/package.json','functions/package-lock.json']
  const isolatedPaths = [...runtimePaths,'tests',...rulesPaths,...firebaseConfigPaths,...dependencyPaths,'playwright.pilot-hosted.config.ts','shared/pilot-readiness-review','shared/pilot-readiness-implementation-review']
  check((await git(['diff','--name-only',review.baselines.blockedStep2M,'--',...runtimePaths])) === '', 'CORRECTION_RUNTIME_DIFF')
  check((await git(['diff','--name-only',review.baselines.blockedStep2M,'--',...rulesPaths])) === '', 'CORRECTION_RULES_DIFF')
  check((await git(['diff','--name-only',review.baselines.blockedStep2M,'--',...uiPaths])) === '', 'CORRECTION_UI_DIFF')
  check((await git(['diff','--name-only',review.baselines.blockedStep2M,'--',...firebaseConfigPaths])) === '', 'CORRECTION_FIREBASE_CONFIG_DIFF')
  check((await git(['diff','--name-only',review.baselines.blockedStep2M,'--',...dependencyPaths])) === '', 'CORRECTION_DEPENDENCY_DIFF')
  check((await git(['diff','--name-only',review.baselines.step2LAcceptance,'--',...isolatedPaths])) === '', 'STEP2L_FROZEN_DIFF')
  check((await git(['diff','--name-only',`${review.baselines.step2LImplementation}..${review.baselines.step2LAcceptance}`,'--',...isolatedPaths])) === '', 'STEP2L_ACCEPTANCE_FROZEN_DIFF')

  const manifest = await readJson('docs/actorlogy/spec-manifest.json')
  const baselineManifest = JSON.parse(await git(['show',`${review.baselines.blockedStep2M}:docs/actorlogy/spec-manifest.json`]))
  check(JSON.stringify(manifest.implementation_allowlist) === JSON.stringify(baselineManifest.implementation_allowlist), 'PRODUCTION_ALLOWLIST_CHANGED')
  const manifestPaths = manifest.document_registry.map(item => item.path)
  const required = ['docs/actorlogy/HUMAN-APPROVAL-028_v1.0.0_Step-2M-External-Change-Gate-Decomposition-Correction.md', sourcePath, ...expectedDocs.map(name => `${docsDirectory}/${name}`), `${artifactDirectory}/firebase-pilot-external-change-review.afecr-0.1-draft.json`, `${artifactDirectory}/dependency-security-evidence.json`, 'scripts/firebase-pilot-external-review-lib.mjs', 'scripts/firebase-pilot-external-review-report.mjs', 'scripts/firebase-pilot-external-review-validate.mjs', 'scripts/firebase-pilot-external-review-scope.mjs', 'scripts/firebase-pilot-external-review-manifest.mjs']
  check(required.every(item => manifestPaths.includes(item)), `MANIFEST_COVERAGE:${required.filter(item => !manifestPaths.includes(item)).join(',')}`)
  check(new Set(manifestPaths).size === manifestPaths.length && new Set(manifest.document_registry.map(item => item.document_id)).size === manifest.document_registry.length, 'MANIFEST_DUPLICATE_ID_OR_PATH')
  for (const itemPath of required) {
    const entry = manifest.document_registry.find(item => item.path === itemPath)
    if (entry) check(entry.sha256 === await sha256File(itemPath) && entry.implementation_authority === false && entry.real_data_authorized === false, `MANIFEST_HASH_OR_AUTHORITY:${itemPath}`)
  }
  for (const entry of manifest.document_registry) {
    try { check(entry.sha256 === await sha256File(entry.path), `MANIFEST_INTEGRITY:${entry.path}`) } catch { errors.push(`MANIFEST_MISSING:${entry.path}`) }
  }
  const approval = await readFile(relativePath('docs','actorlogy','HUMAN-APPROVAL-028_v1.0.0_Step-2M-External-Change-Gate-Decomposition-Correction.md'),'utf8')
  const override = await readFile(relativePath('AGENTS.override.md'),'utf8')
  const handoff = await readFile(relativePath('docs','actorlogy','CODEX_HANDOFF.md'),'utf8')
  check(approval.includes('HUMAN-APPROVAL-028') && approval.includes('ACTIVE'), 'HUMAN_APPROVAL_028')
  check(override.includes('ACTORLOGY_STEP_2M_GATE_DECOMPOSITION_CORRECTION_OVERRIDE'), 'OVERRIDE_MARKER')
  check(handoff.includes('ACTORLOGY_STEP_2M_GATE_DECOMPOSITION_CORRECTION_HANDOFF'), 'HANDOFF_MARKER')
  return errors
}
