import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const sourcePath = 'shared/pilot-readiness-implementation-review/pilot-readiness-implementation-review.v0.1.json'
export const docsDirectory = 'docs/actorlogy/pilot-readiness-implementation-review'
export const artifactDirectory = 'artifacts/pilot-readiness-implementation-review'
export const expectedDocs = [
  'IMPLEMENTATION_REVIEW_OVERVIEW.md',
  'OPEN_GAP_IMPLEMENTATION_MATRIX.md',
  'DEDICATED_PILOT_PROJECT_IMPLEMENTATION_SCOPE.md',
  'FIREBASE_EXTERNAL_CHANGE_MATRIX.md',
  'APP_CHECK_REPLAY_IMPLEMENTATION_SCOPE.md',
  'APP_CHECK_IAM_REQUIREMENTS.md',
  'REPLAY_IDEMPOTENCY_RETRY_CONTRACT.md',
  'HOSTED_APP_CHECK_E2E_IMPLEMENTATION_PLAN.md',
  'RETENTION_IMPLEMENTATION_SCOPE.md',
  'RETENTION_VERIFICATION_PLAN.md',
  'SECURITY_ALERT_IMPLEMENTATION_SCOPE.md',
  'SECURITY_ALERT_TEST_PLAN.md',
  'DEPENDENCY_REMEDIATION_SCOPE.md',
  'RECAPTCHA_PROVIDER_CONFIRMATION.md',
  'IMPLEMENTATION_FILE_MATRIX.md',
  'IMPLEMENTATION_ALLOWLIST_CANDIDATE.md',
  'EXTERNAL_CHANGE_ALLOWLIST_CANDIDATE.md',
  'PILOT_READINESS_IMPLEMENTATION_PRECONDITIONS.md',
  'STEP-2K-LIMITATIONS.md',
]

export const sha256 = value => createHash('sha256').update(value).digest('hex')
export const sha256Json = value => sha256(JSON.stringify(value))
export const relativePath = (...parts) => path.join(root, ...parts)
export const readJson = async relative => JSON.parse(await readFile(relativePath(...relative.split('/')), 'utf8'))
export const loadReview = () => readJson(sourcePath)
export const git = args => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
export const normalizePaths = value => value.split(/\r?\n/).map(item => item.trim().replaceAll('\\', '/')).filter(Boolean)

export const scalar = value => {
  if (Array.isArray(value)) return value.join('<br>')
  if (value && typeof value === 'object') return Object.entries(value).map(([key, item]) => `${key}: ${scalar(item)}`).join('<br>')
  return String(value ?? '')
}

const escapeCell = value => scalar(value).replaceAll('|', '\\|').replaceAll('\n', '<br>')
export const table = (rows, columns) => {
  if (!rows.length) return '_None._\n'
  return `| ${columns.join(' | ')} |\n| ${columns.map(() => '---').join(' | ')} |\n${rows.map(row => `| ${columns.map(column => escapeCell(row[column])).join(' | ')} |`).join('\n')}\n`
}
export const bullets = items => items.length ? `${items.map(item => `- ${scalar(item)}`).join('\n')}\n` : '_None._\n'
export const authorityNotice = review => `> Status: ${review.status} · ${review.reviewVersion} · REVIEW ONLY
>
> PILOT READINESS IMPLEMENTATION AUTHORIZATION = NOT ACTIVE
> PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
> PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
> DEPLOYMENT AUTHORIZATION = NOT ACTIVE
> MIGRATION AUTHORIZATION = NOT ACTIVE
> CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE`
export const document = (review, title, body) => `# ${title}\n\n${authorityNotice(review)}\n\n${body.trim()}\n`

export async function validateReview(review) {
  const errors = []
  const check = (condition, code) => { if (!condition) errors.push(code) }
  const baseline = review.baseline.step2JCommit
  check(review.reviewId === 'APRIR-001', 'REVIEW_ID')
  check(review.reviewVersion === 'APRIR-0.1-DRAFT', 'REVIEW_VERSION')
  check(review.parentReview === 'APRR-0.1-DRAFT', 'PARENT_REVIEW')
  check(review.status === 'PILOT_READINESS_IMPLEMENTATION_AUTHORIZATION_REVIEW', 'STATUS')
  check(git(['rev-parse', baseline]) === '2c0dc6d4111595a72f15393043aa6e8964af871f', 'BASELINE_FULL_SHA')
  check(git(['branch', '--show-current']) === review.branch, 'BRANCH')
  check(review.openGaps.length === 6 && new Set(review.openGaps.map(item => item.gapId)).size === 6, 'SIX_OPEN_GAPS')
  check(review.closedPilotSizeGap.projectCount === 1 && review.closedPilotSizeGap.maximumAuthorizedUsers <= 20 && review.closedPilotSizeGap.client === 'WEB_PWA_ONLY', 'PILOT_ENVELOPE')
  for (const [name, value] of Object.entries(review.authorization)) check(value === false, `AUTHORITY_TRUE:${name}`)
  check(review.functionsRuntime.generation === 'GEN2', 'FUNCTIONS_GENERATION')
  check(review.functionsRuntime.serviceAccountModel === 'GEN2_DEFAULT_COMPUTE_SERVICE_ACCOUNT', 'SERVICE_ACCOUNT_MODEL')
  check(review.functionsRuntime.requiredReplayRole === 'roles/firebaseappcheck.tokenVerifier', 'IAM_ROLE')
  check(review.appCheck.client.sdkApiConfirmed === true && review.appCheck.backend.sdkApiConfirmed === true, 'SDK_APIS_NOT_CONFIRMED')
  check(review.appCheck.backend.alreadyConsumedCandidate.result === 'APP_CHECK_REPLAY_REJECT', 'REPLAY_REJECT')
  check(review.retryOfflineIdempotency.sameLogicalSubmission.includes('fresh') || review.retryOfflineIdempotency.sameLogicalSubmission.includes('new limited-use'), 'FRESH_TOKEN_RETRY')
  check(review.retryOfflineIdempotency.mutatedRetry.includes('IDEMPOTENCY_CONFLICT'), 'MUTATED_RETRY')
  check(review.hostedE2E.cases.length === 6, 'HOSTED_SIX_CASES')
  check(review.retention.policy === 'PROJECT_ACTIVE_PERIOD_PLUS_90_DAYS', 'RETENTION_90_DAYS')
  check(review.retention.operatorOverride.automaticDestructiveOverride === false, 'RETENTION_AUTOMATIC_DESTRUCTION')
  check(review.securityAlerts.events.length === 8 && new Set(review.securityAlerts.events.map(item => item.event)).size === 8, 'EIGHT_CRITICAL_ALERTS')
  check(review.securityAlerts.trafficAndLatency === 'MONITOR_ONLY_UNTIL_BASELINE', 'INVENTED_ALERT_THRESHOLD')
  check(review.dependencies.reachableCriticalHighRuntime === 0 && review.dependencies.nonReachableHighRuntime === 2 && review.dependencies.advisories.length === 2, 'DEPENDENCY_DISPOSITION')
  check(review.dependencies.advisories.every(item => item.fixedVersion && item.dependencyChain && item.actualImportReachability && item.requiredRegressionSuites.length), 'DEPENDENCY_FIELDS')
  check(review.recaptchaProviderDecision.decision === 'KEEP_V3_FOR_INITIAL_PILOT_CANDIDATE', 'RECAPTCHA_DECISION')
  check(review.boundaries.actorSelfCanonicalDirectRead === 'OFF' && review.boundaries.teamChiuCanonicalDirectRead === 'OFF', 'DIRECT_READ_OFF')
  check(review.boundaries.bodyAnswered === 'BLOCKED', 'BODY_NOT_BLOCKED')
  check(review.boundaries.support === 'DEFERRED', 'SUPPORT_NOT_DEFERRED')
  check(review.boundaries.rulesDecision === 'NO_RULES_CHANGE_REQUIRED_FOR_FIRST_HARDENING', 'RULES_DECISION')
  check(review.implementationAllowlistCandidate.active === false && review.implementationAllowlistCandidate.productionImplementationAllowlistModified === false, 'CANDIDATE_ALLOWLIST_ACTIVE')
  check(review.externalChangeAllowlistCandidate.active === false && review.externalChangeAllowlistCandidate.allowedFirebaseExternalChanges.length === 0 && review.externalChangeAllowlistCandidate.allowedIAMChanges.length === 0, 'EXTERNAL_ALLOWLIST_ACTIVE')
  check(review.implementationFileMatrix.every(item => ['ALLOW_IMPLEMENTATION_CANDIDATE', 'NEW_FILE_CANDIDATE', 'EXTERNAL_CONFIG_CANDIDATE', 'IAM_CHANGE_CANDIDATE', 'TEST_ONLY', 'READ_ONLY_DEPENDENCY', 'PROHIBITED'].includes(item.classification)), 'FILE_MATRIX_CLASSIFICATION')
  check(review.externalChangeMatrix.every(item => ['resourceType', 'exactPurpose', 'requiredValue', 'secretOrNonSecret', 'whoPerforms', 'reversible', 'validation', 'rollback', 'authorizationNeeded'].every(field => Object.hasOwn(item, field))), 'EXTERNAL_MATRIX_FIELDS')

  const exactSurfaces = [
    ['src/firebase/config.ts', 'initializeAppCheck(app'],
    ['src/firebase/config.ts', 'getToken(appCheck, false)'],
    ['src/api/apiClient.ts', "headers['X-Firebase-AppCheck']"],
    ['functions/src/middleware.ts', 'getAppCheck().verifyToken(appCheckToken)'],
    ['functions/src/index.ts', "firebase-functions/v2/https"],
    ['functions/src/index.ts', 'setupAppCheckMiddleware(app);'],
    ['functions/src/index.ts', 'setupAuthMiddleware(app);'],
    ['src/stores/useOfflineQueueStore.ts', 'flushQueue: async'],
    ['functions/src/writePath/canonicalIdempotency.ts', "throw new CanonicalWriteError('IDEMPOTENCY_CONFLICT'"],
    ['functions/src/writePath/featureGates.ts', 'GOOGLE_CLOUD_PROJECT'],
    ['functions/src/writePath/auditEvent.ts', 'emitPrivacySafeWriteAudit'],
    ['tests/e2e/preproduction-hardening.spec.ts', 'BLOCKED_BY_LOCAL_APP_CHECK_TEST_ENVIRONMENT'],
  ]
  for (const [file, token] of exactSurfaces) {
    const text = await readFile(relativePath(...file.split('/')), 'utf8')
    check(text.includes(token), `EXACT_SURFACE:${file}:${token}`)
  }
  const appCheckTypes = await readFile(relativePath('node_modules', '@firebase', 'app-check', 'dist', 'app-check-public.d.ts'), 'utf8').catch(() => '')
  const adminTypes = await readFile(relativePath('functions', 'node_modules', 'firebase-admin', 'lib', 'app-check', 'app-check-api.d.ts'), 'utf8').catch(() => '')
  check(appCheckTypes.includes('getLimitedUseToken'), 'INSTALLED_WEB_SDK_LIMITED_TOKEN_API')
  check(adminTypes.includes('consume?: boolean') && adminTypes.includes('alreadyConsumed?: boolean'), 'INSTALLED_ADMIN_SDK_CONSUME_API')

  for (const pin of review.frozenPins) {
    const bytes = await readFile(relativePath(...pin.path.split('/'))).catch(() => null)
    check(bytes && sha256(bytes) === pin.sha256, `FROZEN_PIN:${pin.name}`)
  }
  const zeroDiffGroups = {
    RUNTIME: ['functions/src'],
    RULES: ['firestore.rules', 'storage.rules'],
    UI: ['src'],
    FIREBASE_CONFIG: ['firebase.json', '.firebaserc'],
    APRR: ['shared/pilot-readiness-review', 'docs/actorlogy/pilot-readiness-review', 'scripts/pilot-readiness-review-report.mjs', 'scripts/pilot-readiness-review-validate.mjs', 'scripts/pilot-readiness-dependency-audit.mjs', 'artifacts/pilot-readiness-review'],
    FROZEN_STACK: ['shared/measurement-registry', 'shared/runtime-data-contract', 'shared/questionnaire-definition', 'shared/runtime-read-adapter', 'shared/shadow-compatibility', 'shared/write-migration-design', 'shared/write-path-implementation-review', 'shared/preproduction-hardening-review', 'shared/preproduction-hardening-implementation-review'],
    LOCKFILES: ['package-lock.json', 'functions/package-lock.json'],
  }
  for (const [name, paths] of Object.entries(zeroDiffGroups)) {
    check(!git(['diff', '--name-only', baseline, '--', ...paths]), `${name}_DIFF_NONZERO`)
  }
  const baselineManifest = JSON.parse(git(['show', `${baseline}:docs/actorlogy/spec-manifest.json`]))
  const manifest = await readJson('docs/actorlogy/spec-manifest.json')
  check(sha256Json(baselineManifest.implementation_allowlist) === sha256Json(manifest.implementation_allowlist), 'PRODUCTION_IMPLEMENTATION_ALLOWLIST_CHANGED')
  const ids = manifest.document_registry.map(item => item.document_id)
  const paths = manifest.document_registry.map(item => item.path)
  check(ids.length === new Set(ids).size, 'MANIFEST_DUPLICATE_ID')
  check(paths.length === new Set(paths).size, 'MANIFEST_DUPLICATE_PATH')
  for (const entry of manifest.document_registry) {
    const bytes = await readFile(relativePath(...entry.path.split('/'))).catch(() => null)
    check(bytes && sha256(bytes) === entry.sha256, `MANIFEST_HASH:${entry.document_id}`)
  }
  const requiredPaths = [
    'AGENTS.override.md',
    'docs/actorlogy/CODEX_HANDOFF.md',
    'docs/actorlogy/HUMAN-APPROVAL-024_v1.0.0_Step-2K-Pilot-Readiness-Implementation-Authorization-Review.md',
    sourcePath,
    ...expectedDocs.map(name => `${docsDirectory}/${name}`),
    `${artifactDirectory}/pilot-readiness-implementation-review.aprir-0.1-draft.json`,
    `${artifactDirectory}/dependency-advisory-evidence.json`,
    'scripts/pilot-readiness-impl-review-lib.mjs',
    'scripts/pilot-readiness-impl-review-report.mjs',
    'scripts/pilot-readiness-impl-review-validate.mjs',
    'scripts/pilot-readiness-impl-review-manifest.mjs',
  ]
  check(requiredPaths.every(item => paths.includes(item)), `MANIFEST_COVERAGE:${requiredPaths.filter(item => !paths.includes(item)).join(',')}`)
  const packageJson = await readJson('package.json')
  check(packageJson.scripts?.['pilot-impl-review:validate'] && packageJson.scripts?.['pilot-impl-review:check-drift'], 'PACKAGE_REVIEW_SCRIPTS')
  const approval = await readFile(relativePath('docs', 'actorlogy', 'HUMAN-APPROVAL-024_v1.0.0_Step-2K-Pilot-Readiness-Implementation-Authorization-Review.md'), 'utf8')
  const override = await readFile(relativePath('AGENTS.override.md'), 'utf8')
  const handoff = await readFile(relativePath('docs', 'actorlogy', 'CODEX_HANDOFF.md'), 'utf8')
  check(approval.includes('**상태:** ACTIVE') && approval.includes('**상태:** APPROVED'), 'HUMAN_APPROVAL_024')
  check(override.includes('ACTORLOGY_STEP_2K_PILOT_READINESS_IMPLEMENTATION_REVIEW_OVERRIDE'), 'OVERRIDE_MARKER')
  check(handoff.includes('ACTORLOGY_STEP_2K_PILOT_READINESS_IMPLEMENTATION_REVIEW_HANDOFF'), 'HANDOFF_MARKER')
  return errors
}
