import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { artifactDirectory, bullets, docsDirectory, document, loadReview, relativePath, scalar, table } from './pilot-readiness-impl-review-lib.mjs'

const review = await loadReview()
const check = process.argv.includes('--check')
const docs = new Map()
const metaRows = ['reviewId', 'reviewVersion', 'parentReview', 'status', 'reviewDate', 'branch'].map(field => ({ field, value: review[field] }))
const gapRows = review.openGaps.map(item => ({ gapId: item.gapId, name: item.name, threats: item.threats, candidateControl: item.candidateControl, codeSurface: item.codeSurface, externalFirebaseSurface: item.externalFirebaseSurface, iamRequirement: item.iamRequirement, tests: item.tests, remainingRisk: item.remainingRisk, authorization: item.authorization }))

docs.set('IMPLEMENTATION_REVIEW_OVERVIEW.md', document(review, 'Actorlogy Step 2K Pilot Readiness Implementation Authorization Review', `## Metadata

${table(metaRows, ['field', 'value'])}
## Authorization Gate

${table(Object.entries(review.authorization).map(([flag, value]) => ({ flag, value })), ['flag', 'value'])}
## Branch and Full Baseline

- Branch: \`${review.branch}\`
- Step 2J full baseline: \`${review.baseline.step2JCommit}\`
- Parent: ${review.baseline.step2JReviewId} / ${review.baseline.step2JReviewVersion}

## Frozen Pins

${table(review.frozenPins, ['name', 'path', 'sha256'])}
## Final Gate

${table(Object.entries(review.finalGate).map(([field, value]) => ({ field, value })), ['field', 'value'])}`))

docs.set('OPEN_GAP_IMPLEMENTATION_MATRIX.md', document(review, 'Open Gap Implementation Matrix', `${table(gapRows, ['gapId', 'name', 'threats', 'candidateControl', 'codeSurface', 'externalFirebaseSurface', 'iamRequirement', 'tests', 'remainingRisk', 'authorization'])}
PILOT-GAP-006 remains closed at one project, maximum 20 authorized users and Web/PWA only.`))

docs.set('DEDICATED_PILOT_PROJECT_IMPLEMENTATION_SCOPE.md', document(review, 'Dedicated Pilot Project Implementation Scope', `## Decision

The initial Pilot requires a dedicated Firebase project. Development/emulator reuse is not accepted. The actual project ID, project number and Web App ID remain \`${review.dedicatedPilotProject.actualProjectId}\`.

## Repository Identity Loading

${table(review.dedicatedPilotProject.repositoryIdentityLoading, ['filePath', 'symbol', 'source', 'hardcoded'])}
## External Requirements

${bullets(review.dedicatedPilotProject.requiredExternalConfiguration)}
## Rollback and Decommission

${bullets(review.dedicatedPilotProject.rollbackDecommission)}`))

docs.set('FIREBASE_EXTERNAL_CHANGE_MATRIX.md', document(review, 'Firebase External Change Matrix', `${table(review.externalChangeMatrix, ['resourceType', 'exactPurpose', 'requiredValue', 'secretOrNonSecret', 'whoPerforms', 'reversible', 'validation', 'rollback', 'authorizationNeeded'])}
No listed change is active or authorized by Step 2K.`))

docs.set('APP_CHECK_REPLAY_IMPLEMENTATION_SCOPE.md', document(review, 'App Check Replay Implementation Scope', `## Installed SDK Evidence

${table(Object.entries(review.appCheck.installedVersions).map(([packageName, version]) => ({ packageName, version })), ['packageName', 'version'])}
## Client Exact Surface

${table(Object.entries(review.appCheck.client).filter(([, value]) => value && typeof value === 'object').map(([surface, value]) => ({ surface, ...value })), ['surface', 'filePath', 'symbol', 'api', 'behavior', 'scope', 'timing'])}
## Backend Exact Surface

${table(Object.entries(review.appCheck.backend).filter(([, value]) => value && typeof value === 'object' && !Array.isArray(value)).map(([surface, value]) => ({ surface, ...value })), ['surface', 'filePath', 'symbol', 'api', 'consume', 'condition', 'result', 'httpStatus', 'continue'])}
## Middleware Ordering

${bullets(review.appCheck.backend.middlewareOrdering)}
${review.appCheck.backend.orderingDecision}

## Official Semantics

${table(Object.entries(review.appCheck.officialSemantics).map(([field, value]) => ({ field, value })), ['field', 'value'])}`))

docs.set('APP_CHECK_IAM_REQUIREMENTS.md', document(review, 'App Check IAM Requirements', `${table(Object.entries(review.functionsRuntime).map(([field, value]) => ({ field, value })), ['field', 'value'])}
The current code is Gen2 and does not set an explicit service account. Therefore the candidate principal class is the Gen2 default Compute service account. The exact email cannot be instantiated before Product Owner supplies the dedicated project number. No IAM binding was changed.`))

docs.set('REPLAY_IDEMPOTENCY_RETRY_CONTRACT.md', document(review, 'Replay, Idempotency and Retry Contract', `## Failure and Retry Matrix

${table(review.replayFailureContract, ['condition', 'client', 'server', 'retry', 'result'])}
## Exact Current Surfaces

${table(Object.entries(review.retryOfflineIdempotency).filter(([, value]) => value && typeof value === 'object').map(([surface, value]) => ({ surface, ...value })), ['surface', 'filePath', 'symbols', 'symbol', 'current', 'identity', 'scope', 'payloadMutationCheck', 'limitation'])}
## Frozen Semantics

- Same logical submission: ${review.retryOfflineIdempotency.sameLogicalSubmission}
- Mutated retry: ${review.retryOfflineIdempotency.mutatedRetry}
- Known implementation gap: ${review.retryOfflineIdempotency.knownGap}`))

docs.set('HOSTED_APP_CHECK_E2E_IMPLEMENTATION_PLAN.md', document(review, 'Hosted App Check E2E Implementation Plan', `- Tooling: ${review.hostedE2E.tooling}
- Candidate files: ${review.hostedE2E.candidateFiles.join(', ')}
- Execution: **${review.hostedE2E.executionNow}**

## Required Environment

${bullets(review.hostedE2E.requiredEnvironment)}
## Cases

${table(review.hostedE2E.cases, ['id', 'name', 'token', 'request', 'expected'])}
## Cleanup

${review.hostedE2E.cleanup}`))

docs.set('RETENTION_IMPLEMENTATION_SCOPE.md', document(review, 'Retention Implementation Scope', `## Policy and Source

${table([
  { field: 'policy', value: review.retention.policy },
  { field: 'projectEndSource', value: review.retention.projectEndSource },
  { field: 'expiryComputation', value: review.retention.expiryComputation },
  { field: 'implementationDecision', value: review.retention.implementationDecision },
], ['field', 'value'])}
## Decision Rationale

${review.retention.decisionReason}

## Job Candidate

${table(Object.entries(review.retention.jobCandidate).map(([field, value]) => ({ field, value })), ['field', 'value'])}
## Disposition and Exclusions

${table(Object.entries(review.retention.disposition).map(([field, value]) => ({ field, value })), ['field', 'value'])}
${bullets(review.retention.exclusions)}
## Operator Override

${table(Object.entries(review.retention.operatorOverride).map(([field, value]) => ({ field, value })), ['field', 'value'])}`))

docs.set('RETENTION_VERIFICATION_PLAN.md', document(review, 'Retention Verification Plan', `## Required Verification

${bullets(review.retention.verification)}
## Audit Receipt Fields

${bullets(review.retention.auditEvidence)}
Automatic destructive deletion is not authorized. Tests must use synthetic data in a verified emulator before any hosted dry run.`))

docs.set('SECURITY_ALERT_IMPLEMENTATION_SCOPE.md', document(review, 'Security Alert Implementation Scope', `## Event Contract

- Threshold: ${review.securityAlerts.threshold}
- Traffic/latency: ${review.securityAlerts.trafficAndLatency}
- Emitter: \`${review.securityAlerts.emitterCandidate}\`
- Gate off: \`${review.securityAlerts.gateOffCandidate}\`
- Owner: ${review.securityAlerts.owner}; escalation: ${review.securityAlerts.operationalEscalation} → ${review.securityAlerts.productOwnerEscalation}

Allowed fields:

${bullets(review.securityAlerts.eventSchema)}
Prohibited fields:

${bullets(review.securityAlerts.prohibitedEventFields)}
## Eight Critical Events

${table(review.securityAlerts.events, ['event', 'detectionSource', 'loggingSource', 'gateAction', 'test'])}
## External Configuration

${bullets(review.securityAlerts.externalConfiguration)}`))

docs.set('SECURITY_ALERT_TEST_PLAN.md', document(review, 'Security Alert Test Plan', `${table(review.securityAlerts.events.map(item => ({ id: item.test.split(' ')[0], event: item.event, method: item.test, expected: `one closed-metadata event; ${item.gateAction}` })), ['id', 'event', 'method', 'expected'])}
All eight tests are implementation candidates and were not run as deployed alerts in Step 2K.`))

docs.set('DEPENDENCY_REMEDIATION_SCOPE.md', document(review, 'Dependency Remediation Scope', `## Current Gate

- Reachable Critical/High runtime advisories: ${review.dependencies.reachableCriticalHighRuntime}
- Non-reachable High runtime advisories requiring disposition: ${review.dependencies.nonReachableHighRuntime}
- Mutation: ${review.dependencies.mutation}

${table(review.dependencies.advisories, ['id', 'package', 'severity', 'dependencyChain', 'installedVersion', 'affectedVersion', 'fixedVersion', 'actualImportReachability', 'exploitPrecondition', 'productionBundlePresence', 'functionsRuntimePresence', 'upgradeCandidateFiles', 'compatibilityRisk', 'requiredRegressionSuites', 'recommendation', 'acceptanceAlternative'])}
No \`npm audit fix\`, install, lockfile mutation or dependency upgrade was performed.`))

docs.set('RECAPTCHA_PROVIDER_CONFIRMATION.md', document(review, 'reCAPTCHA Provider Confirmation', `${table(Object.entries(review.recaptchaProviderDecision).map(([field, value]) => ({ field, value })), ['field', 'value'])}
The current exact initialization is \`src/firebase/config.ts::initializeAppCheck\` with \`ReCaptchaV3Provider\`. Enterprise migration is not implicitly included.`))

docs.set('IMPLEMENTATION_FILE_MATRIX.md', document(review, 'Implementation File Matrix', `${table(review.implementationFileMatrix, ['filePath', 'symbol', 'gapId', 'classification', 'changePurpose', 'securityImpact', 'firebaseExternalChange', 'iamChange', 'requiresHostedE2E', 'requiresEmulator', 'requiresBrowserE2E', 'rollbackImpact'])}`))

docs.set('IMPLEMENTATION_ALLOWLIST_CANDIDATE.md', document(review, 'Implementation Allowlist Candidate', `This candidate is inactive and does not modify the Production \`implementation_allowlist\`.

## Allowed Existing Files

${bullets(review.implementationAllowlistCandidate.allowedExistingFiles)}
## Allowed Existing Symbols

${Object.entries(review.implementationAllowlistCandidate.allowedExistingSymbols).map(([file, symbols]) => `### ${file}\n\n${bullets(symbols)}`).join('\n')}
## Allowed New Files

${bullets(review.implementationAllowlistCandidate.allowedNewFiles)}
## Allowed Test Files

${bullets(review.implementationAllowlistCandidate.allowedTestFiles)}
## Candidate Package Changes

${bullets(review.implementationAllowlistCandidate.allowedPackageChanges)}
## Active Dependency/Firebase/IAM Changes

- Dependency changes: ${scalar(review.implementationAllowlistCandidate.allowedDependencyChanges) || 'None (not active)'}
- Firebase external changes: ${scalar(review.implementationAllowlistCandidate.allowedFirebaseExternalChanges) || 'None (not active)'}
- IAM changes: ${scalar(review.implementationAllowlistCandidate.allowedIAMChanges) || 'None (not active)'}

## Prohibited

${bullets([...review.implementationAllowlistCandidate.prohibitedFiles, ...review.implementationAllowlistCandidate.prohibitedExternalChanges])}`))

docs.set('EXTERNAL_CHANGE_ALLOWLIST_CANDIDATE.md', document(review, 'External Change Allowlist Candidate', `${table(Object.entries(review.externalChangeAllowlistCandidate).map(([field, value]) => ({ field, value })), ['field', 'value'])}
This is an inventory of future resources, not permission to create or change them.`))

docs.set('PILOT_READINESS_IMPLEMENTATION_PRECONDITIONS.md', document(review, 'Pilot Readiness Implementation Preconditions', `## Required Tests

${bullets(review.testsRequired)}
## Remaining P0/P1

${table(review.remainingP0P1, ['priority', 'item', 'owner', 'status'])}
## External Authorization Boundary

Every external change requires a later approval naming the exact project, principal, value, operator, validation and rollback. Review PASS is not implementation or Pilot activation.`))

docs.set('STEP-2K-LIMITATIONS.md', document(review, 'Step 2K Limitations', `Step 2K inspected repository source, installed SDK APIs, lockfiles and official public documentation. It did not access a Firebase project, Console or project API; did not create a project; did not change IAM, App Check, Hosting, Rules, Runtime, UI or dependencies; and did not deploy, migrate, backfill or delete data.

## Preserved Boundaries

${table(Object.entries(review.boundaries).map(([field, value]) => ({ field, value })), ['field', 'value'])}
## Official References

${bullets(review.officialReferences)}
Real actor/staff data used: **NO**. Synthetic hosted execution: **NOT RUN**. Production access: **0**.`))

const dependencyArtifact = `${JSON.stringify({
  evidenceId: 'APRIR-001-DEPENDENCY-ADVISORY-EVIDENCE',
  reviewVersion: review.reviewVersion,
  capturedAt: `${review.reviewDate}T00:00:00+09:00`,
  commands: review.dependencies.commands,
  mutation: review.dependencies.mutation,
  reachableCriticalHighRuntime: review.dependencies.reachableCriticalHighRuntime,
  nonReachableHighRuntime: review.dependencies.nonReachableHighRuntime,
  advisories: review.dependencies.advisories,
}, null, 2)}\n`
const summaryArtifact = `${JSON.stringify({
  reviewId: review.reviewId,
  reviewVersion: review.reviewVersion,
  parentReview: review.parentReview,
  source: 'shared/pilot-readiness-implementation-review/pilot-readiness-implementation-review.v0.1.json',
  baseline: review.baseline.step2JCommit,
  openGapCount: review.openGaps.length,
  fileMatrixCount: review.implementationFileMatrix.length,
  externalChangeCount: review.externalChangeMatrix.length,
  hostedCaseCount: review.hostedE2E.cases.length,
  criticalAlertCount: review.securityAlerts.events.length,
  highAdvisoryCount: review.dependencies.advisories.length,
  authority: review.authorization,
  finalGate: review.finalGate,
}, null, 2)}\n`

async function emit(relative, content) {
  const target = relativePath(...relative.split('/'))
  const normalized = content.endsWith('\n') ? content : `${content}\n`
  if (check) {
    const current = await readFile(target, 'utf8').catch(() => null)
    if (current !== normalized) throw new Error(`DRIFT:${relative}`)
    return
  }
  await mkdir(path.dirname(target), { recursive: true })
  await writeFile(target, normalized, 'utf8')
}

for (const [name, content] of docs) await emit(`${docsDirectory}/${name}`, content)
await emit(`${artifactDirectory}/dependency-advisory-evidence.json`, dependencyArtifact)
await emit(`${artifactDirectory}/pilot-readiness-implementation-review.aprir-0.1-draft.json`, summaryArtifact)
console.log(check ? `APRIR report drift PASS (${docs.size + 2} files)` : `APRIR deterministic report generated (${docs.size + 2} files)`)
