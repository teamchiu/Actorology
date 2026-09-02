import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { artifactDirectory, bullets, docsDirectory, document, loadReview, relativePath, scalar, table } from './firebase-pilot-external-review-lib.mjs'

const review = await loadReview()
const check = process.argv.includes('--check')
const docs = new Map()
const authorityRows = Object.entries(review.authorization).map(([flag, value]) => ({ flag, value }))
const matrixColumns = ['id','gate','resource','purpose','exactCandidate','classification','operator','preconditions','validation','rollback','reversible','authority']
const gateColumns = ['id','eligibilityKey','name','purpose','prerequisites','currentStatus','eligible','blockers','boundary']

docs.set('EXTERNAL_CHANGE_REVIEW_OVERVIEW.md', document(review, 'Step 2M Firebase Pilot External Change Review Overview', `## Authorization Gate

${table(authorityRows, ['flag','value'])}
## Baselines

- Step 2L implementation: \`${review.baselines.step2LImplementation}\`
- Step 2L acceptance: \`${review.baselines.step2LAcceptance}\`
- Blocked Step 2M correction baseline: \`${review.baselines.blockedStep2M}\`
- Branch: \`${review.branch}\`

## Gate A-G Current State

${table(review.externalChangeGates, gateColumns)}

## Review Result

${table(Object.entries(review.finalGate).map(([field,value]) => ({ field, value })), ['field','value'])}
## Verification

${table(Object.entries(review.verification).filter(([,value]) => !Array.isArray(value)).map(([field,value]) => ({ field,value })), ['field','value'])}
This package is accepted as the blocked Step 2M baseline. Gate decomposition passed, but no external-change, IAM, Hosted E2E, Production Write/Pilot, or deployment authority is active.`))

docs.set('EXTERNAL_CHANGE_GATE_MODEL.md', document(review, 'External Change Gate A-G Model', `## Separate Eligibility

${table(Object.entries(review.gateEligibility).map(([eligibilityKey,eligible]) => ({ eligibilityKey, eligible })), ['eligibilityKey','eligible'])}

## Ordered Gates

${table(review.externalChangeGates, gateColumns)}

Every gate has its own prerequisites and causal blockers. An earlier gate PASS never grants a later gate, deployment, or Production Pilot authority.`))

docs.set('PILOT_PROJECT_IDENTITY_REQUIREMENTS.md', document(review, 'Pilot Project Identity Requirements', `${table(Object.entries(review.projectIdentity).map(([field,value]) => ({ field,value })), ['field','value'])}
No actual Pilot Project ID was invented, selected, or guessed. The existing local CLI alias is evidence of repository state only and is neither selected nor authorized for Pilot use. Availability remains **UNVERIFIED** because project access/search is prohibited. An ID conflict requires **STOP / NO_ALTERNATE_ID_AUTOMATICALLY_SELECTED**.`))

docs.set('REGION_LOCATION_DECISION.md', document(review, 'Region and Location Decision', `${table(Object.entries(review.regionLocation).map(([field,value]) => ({ field,value })), ['field','value'])}
The Repository candidate is \`asia-northeast3\` for both Gen2 Functions and the default Firestore database. The actual cloud database location was not queried. Database creation must STOP if the owner-approved project cannot satisfy the location decision or already has a different immutable location.`))

docs.set('FIREBASE_RESOURCE_MATRIX.md', document(review, 'Firebase Resource Matrix', `${table(review.externalChangeMatrix, matrixColumns)}
Every row is an inactive candidate. Project creation, non-reversible database/bucket creation, deployment, IAM, monitoring and Scheduler operations require their own exact authorization.`))

docs.set('GEN2_SERVICE_ACCOUNT_REVIEW.md', document(review, 'Gen2 Service Account Review', `${table(Object.entries(review.serviceAccount).map(([field,value]) => ({ field,value })), ['field','value'])}
Repository evidence establishes Gen2 and the absence of an explicit service-account override. It does not establish the actual deployed principal. This does **not** block Gate A or Gate B. Its earliest blocking gate is **Gate C**, where the actual principal must be independently verified before any IAM grant.`))

docs.set('APP_CHECK_IAM_CHANGE_SCOPE.md', document(review, 'App Check IAM Change Scope', `## Exact Candidate

- Principal: \`${review.serviceAccount.expectedPrincipalTemplate}\`, only after actual runtime verification.
- Role: \`${review.serviceAccount.exactRoleCandidate}\`.
- Permission: \`${review.serviceAccount.exactPermission}\`.
- Project: exact owner-approved dedicated Pilot project only.

## Validation

${review.serviceAccount.validation}

## Rollback

${review.serviceAccount.rollback}

No broader App Check Admin role, project Editor role, or wildcard principal is permitted by this candidate. IAM mutation now: **${review.serviceAccount.mutationNow}**.`))

docs.set('APP_CHECK_EXTERNAL_CONFIGURATION_SCOPE.md', document(review, 'App Check External Configuration Scope', `## Official Semantics

${table(review.officialFirebaseEvidence.filter(item => item.topic.includes('APP_CHECK') || item.topic.includes('TOKEN') || item.topic === 'BACKEND_CONSUMPTION'), ['topic','finding','url','verifiedOn'])}
## External Candidate Rows

${table(review.externalChangeMatrix.filter(item => ['EXT-008','EXT-009'].includes(item.id)), matrixColumns)}
The existing local implementation remains default-OFF and cannot be activated by client configuration. reCAPTCHA v3 is the current provider candidate; Enterprise migration is outside scope.`))

docs.set('HOSTED_E2E_01_07_PLAN.md', document(review, 'Hosted E2E HOSTED-01..07 Plan', `- Execution now: **${review.hostedE2E.executionNow}**
- Actual network executions: **${review.hostedE2E.actualNetworkExecutionCount}**
- Synthetic only: **${review.hostedE2E.syntheticOnly}**

${table(review.hostedE2E.cases, ['id','name','request','expected'])}
## Preconditions

${bullets(review.hostedE2E.preconditions)}
## Cleanup

${review.hostedE2E.cleanup}`))

docs.set('WRONG_PROJECT_TOKEN_TEST.md', document(review, 'Wrong Project and Wrong App Token Test', `HOSTED-07 has two required variants:

1. A limited-use token whose verified subject belongs to a non-target project is sent to the target synthetic endpoint.
2. A limited-use token minted for a non-target Web App is sent to the target synthetic endpoint.

Both must return 401, execute downstream writes **0** times, and produce no raw token or token-claim logging. Test projects/apps and access must be explicitly named in a later authorization; this review did not create, select, or access them.`))

docs.set('HOSTED_DEPLOYMENT_BOUNDARY.md', document(review, 'Hosted Deployment Boundary', `${table(review.externalExecutionGraph.filter(item => ['GATE_D','GATE_E','GATE_G'].includes(item.gate)), ['order','gate','phase','go','stop','rollback','evidence'])}
Hosted synthetic validation deployment is a temporary validation surface. It does not authorize or imply Production Pilot deployment. Each needs a separate owner decision naming the exact release, project, operator, values, evidence and rollback.`))

docs.set('ENDED_AT_AUTHORITY_REVIEW.md', document(review, 'productions/{productionId}.endedAt Authority Review', `${table(Object.entries(review.endedAtAuthority).map(([field,value]) => ({ field,value })), ['field','value'])}
The local retention function accepts caller-supplied \`endedAt\`; it does not establish Firestore lifecycle authority. Production creation writes no \`endedAt\`, and no archive/reopen/correction writer exists. Result: **${review.endedAtAuthority.result}**. This does not block empty-project creation or synthetic infrastructure; its earliest real-Pilot blocker is **Gate F**. No value may be inferred from last check-in or current date.`))

docs.set('RETENTION_DISPOSITION_MATRIX.md', document(review, 'Retention Disposition Matrix', `${table(review.retention.classes, ['recordClass','disposition','currentAction'])}
Unknown classes are never auto-deleted. Excluded classes remain preserved, and deidentified aggregates require independent deidentification verification. Actual deletion count: **${review.retention.actualDeletionCount}**.`))

docs.set('RETENTION_EXTERNAL_OPERATION_PLAN.md', document(review, 'Retention External Operation Plan', `## Required Sequence

${review.retention.sequence.map((item,index) => `${index + 1}. ${item}`).join('\n')}

The sequence cannot begin beyond design review while \`endedAt\` authority is unresolved. This does not block Gate A project creation. \`retentionExecutionEnabled\` remains **${review.retention.executionEnabled}**. Scheduler creation, dry-run against hosted data, destructive execution and verification are separate external actions and are not authorized here.`))

docs.set('SECURITY_MONITORING_EXTERNAL_SCOPE.md', document(review, 'Security Monitoring External Scope', `- Threshold candidate: ${review.securityMonitoring.threshold}
- Payload policy: ${review.securityMonitoring.payloadPolicy}
- External delivery now: **${review.securityMonitoring.externalDeliveryNow}**

${table(review.securityMonitoring.events, ['event','metric','source','action'])}
The eight event classes are exact. Monitoring policies, notification channels and synthetic delivery checks require later external-change authorization. No PII-shaped field may enter event payloads or receipts.`))

docs.set('RECONCILIATION_OWNERSHIP.md', document(review, 'Reconciliation Ownership', `| Condition | Immediate owner | Required action | Product Owner boundary |
| --- | --- | --- | --- |
| Canonical/Legacy unexplained mismatch | Authorized operations operator | canonical gate OFF; preserve Legacy record and privacy-safe evidence | escalation required before any reconciliation mutation |
| Unauthorized read/write accepted | Security operator | affected surface and Pilot gate OFF | incident decision and scope review |
| App Check/IAM failure | Cloud/IAM operator | retain queue; no write; verify exact principal/binding | no broader role without approval |
| Retention ambiguity | Data governance operator | classify as UNKNOWN; no deletion | disposition and execution approval required |

Reconciliation may inspect synthetic or closed metadata only in this phase. It cannot mutate actual records, suppress Legacy authority, or infer missing lifecycle timestamps.`))

docs.set('DEPENDENCY_SECURITY_GATE.md', document(review, 'Dependency Security Gate', `## Current Read-only Audit

${table([
  { workspace:'root', ...review.dependencySecurity.rootCounts },
  { workspace:'functions', ...review.dependencySecurity.functionsCounts },
], ['workspace','total','critical','high','moderate','low'])}
## High Advisory Disposition

${table(review.dependencySecurity.advisories, ['id','package','severity','installed','fixed','paths','classification','evidence'])}
- Unknown High/Critical: **${review.dependencySecurity.unknownHighCriticalCount}**
- Unresolved High acceptance/remediation items: **${review.dependencySecurity.unresolvedHighAcceptanceCount}**
- Gate: **${review.dependencySecurity.pilotGate}**
- Earliest blocking gate: **${review.dependencySecurity.earliestBlockingGate}**
- Blanket acceptance allowed: **${review.dependencySecurity.blanketAcceptanceAllowed}**

## Required Fields for Each Explicit Security Acceptance

${bullets(review.dependencySecurity.securityAcceptanceRequiredFields)}

No install, override, \`npm audit fix\`, package manifest or lockfile mutation was performed. Non-reachability is evidence, not vulnerability acceptance. Every current High advisory needs its own remediation or explicit evidence-based security acceptance before Gate D.`))

docs.set('LEGACY_IDEMPOTENCY_PILOT_DECISION.md', document(review, 'Legacy Idempotency Pilot Decision', `## Recommendation

**${review.legacyIdempotency.recommendation}**

${bullets(review.legacyIdempotency.evidence)}

- Current protection: ${review.legacyIdempotency.currentProtection}
- Limitation: ${review.legacyIdempotency.limitation}
- Required before: **${review.legacyIdempotency.requiredBeforeGate}**
- Earliest blocking gate: **${review.legacyIdempotency.earliestBlockingGate}**
- Contract change now: **${review.legacyIdempotency.contractChangeNow}**

## Required Workstream

${review.legacyIdempotency.requiredWorkstream.map((item,index) => `${index + 1}. ${item}`).join('\n')}

## Required Concerns

${bullets(review.legacyIdempotency.requiredConcerns)}

Actor/day document uniqueness prevents duplicate documents but does not prove retry payload equivalence. App Check freshness is not business idempotency. Gate D still requires a disposition sufficient to preserve HOSTED-06 retry integrity, but the feature's earliest mandatory real-Pilot blocker is Gate F.`))

docs.set('SECRETS_CONFIGURATION_CLASSIFICATION.md', document(review, 'Secrets and Configuration Classification', `${table(review.configClassification, ['item','class','rule'])}
Only five classifications are allowed: PUBLIC_CLIENT_CONFIG, SERVER_NON_SECRET_CONFIG, SERVER_SECRET, IAM_BINDING and FIREBASE_RESOURCE_IDENTITY. No secret value, real token, credential or notification endpoint was read or recorded.`))

docs.set('EXTERNAL_CHANGE_ORDERING.md', document(review, 'External Change Ordering', `${table(review.externalExecutionGraph, ['order','gate','phase','go','stop','rollback','evidence'])}
Every transition is fail-closed. A prior phase's authorization never carries forward implicitly. STOP means do not continue to the next external action; it does not authorize a workaround.`))

docs.set('EXTERNAL_CHANGE_MATRIX.md', document(review, 'External Change Matrix', `${table(review.externalChangeMatrix, matrixColumns)}
The matrix is exact to EXT-001..011. No row is active. Non-reversible resources have explicit STOP conditions and decommission/disposition treatment rather than a false promise of full rollback.`))

docs.set('EXTERNAL_CHANGE_ALLOWLIST_CANDIDATE.md', document(review, 'External Change Allowlist Candidate', `- Active: **${review.allowlistCandidate.active}**
- Production implementation allowlist changed: **${review.allowlistCandidate.productionImplementationAllowlistChanged}**

## Candidate IDs

${bullets(review.allowlistCandidate.reviewOnlyResources)}
## Prohibited Until Separate Approval

${bullets(review.allowlistCandidate.prohibitedUntilSeparateApproval)}
This is a review inventory, not executable authority.`))

docs.set('STOP_ROLLBACK_MATRIX.md', document(review, 'STOP and Rollback Matrix', `${table(review.externalExecutionGraph, ['phase','stop','rollback','evidence'])}
Global emergency order: stop new requests, set Pilot/canonical/retention gates false, preserve privacy-safe evidence, verify downstream write counts, then perform only the exact separately authorized rollback. Never delete evidence or actual records merely to restore a green test.`))

docs.set('PILOT_EXTERNAL_PRECONDITIONS.md', document(review, 'Pilot External Preconditions', `## Open P0/P1

${table(review.blockers, ['priority','id','item','earliestBlockingGate','closure'])}
## Gate A-G Status

${table(review.externalChangeGates, ['id','name','currentStatus','eligible','blockers'])}
## Gate

- Review package integrity: **${review.finalGate.reviewPackageIntegrity}**
- External-change readiness: **${review.finalGate.externalChangeReadiness}**
- Eligibility: **${review.finalGate.eligibility}**

All P0/P1 items must close with evidence before external-change authorization or Production Pilot approval can be considered.`))

docs.set('STEP-2M-LIMITATIONS.md', document(review, 'Step 2M Limitations', `Step 2M used Repository source, local Git history, lockfiles, read-only npm advisory output and official Firebase documentation. It did not access Firebase/GCP projects or Console, create or select a project, mutate IAM, run Hosted E2E, acquire real App Check tokens, deploy, configure monitoring/Scheduler, execute retention, access real data, or change Runtime/Rules/UI/tests/dependencies.

## Cloud-zero Evidence

${table(Object.entries(review.reviewBoundary).map(([field,value]) => ({ field,value })), ['field','value'])}
## Isolation

${table(Object.entries(review.isolation).map(([field,value]) => ({ field,value })), ['field','value'])}
## Historical Validators

${table(review.verification.historicalBranchScopedValidators, ['validator','result','detail'])}
Historical validators were not weakened or edited. Current canonical frozen-contract validators passed, and the independent Step 2M isolation validator passed.

## Official References

${bullets(review.officialFirebaseEvidence.map(item => `${item.topic}: ${item.url} (verified ${item.verifiedOn})`))}`))

const summaryArtifact = `${JSON.stringify({
  reviewId: review.reviewId,
  reviewVersion: review.reviewVersion,
  parentReview: review.parentReview,
  correction: review.correction,
  baselines: review.baselines,
  gateEligibility: review.gateEligibility,
  externalChangeGates: review.externalChangeGates,
  externalChangeRows: review.externalChangeMatrix.length,
  hostedCases: review.hostedE2E.cases.length,
  securityEvents: review.securityMonitoring.events.length,
  highAdvisories: review.dependencySecurity.advisories.length,
  blockers: review.blockers,
  authority: review.authorization,
  cloudZero: review.reviewBoundary,
  verification: review.verification,
  finalGate: review.finalGate,
}, null, 2)}\n`
const dependencyArtifact = `${JSON.stringify({
  evidenceId: 'AFECR-001-DEPENDENCY-SECURITY-EVIDENCE',
  capturedAt: '2026-09-01T00:00:00+09:00',
  commands: review.dependencySecurity.commands,
  counts: { root: review.dependencySecurity.rootCounts, functions: review.dependencySecurity.functionsCounts },
  mutation: review.dependencySecurity.mutation,
  advisories: review.dependencySecurity.advisories,
  gate: review.dependencySecurity.pilotGate,
}, null, 2)}\n`

async function emit(relative, content) {
  const target = relativePath(...relative.split('/'))
  const normalized = content.endsWith('\n') ? content : `${content}\n`
  if (check) {
    const current = await readFile(target, 'utf8').catch(() => null)
    if (current?.replaceAll('\r\n','\n') !== normalized.replaceAll('\r\n','\n')) throw new Error(`DRIFT:${relative}`)
    return
  }
  await mkdir(path.dirname(target), { recursive: true })
  await writeFile(target, normalized, 'utf8')
}

for (const [name, content] of docs) await emit(`${docsDirectory}/${name}`, content)
await emit(`${artifactDirectory}/firebase-pilot-external-change-review.afecr-0.1-draft.json`, summaryArtifact)
await emit(`${artifactDirectory}/dependency-security-evidence.json`, dependencyArtifact)
console.log(check ? `AFECR report drift PASS (${docs.size + 2} files)` : `AFECR deterministic report generated (${docs.size + 2} files)`)
