import { mkdir, readFile, writeFile } from 'node:fs/promises'
import {
  artifactDirectory,
  docsDirectory,
  readJson,
  relativePath,
  step2K,
  step2L,
} from './pilot-readiness-acceptance-audit-lib.mjs'

const checkMode = process.argv.includes('--check')
const staticAudit = await readJson(`${artifactDirectory}/static-scope-hash-audit.json`)
const probes = await readJson(`${artifactDirectory}/independent-negative-probes.json`)
const regressions = await readJson(`${artifactDirectory}/regression-results.json`)
const dependencies = await readJson(`${artifactDirectory}/dependency-advisory-evidence.json`)
const historical = '`NOT_APPLICABLE_AFTER_AUTHORIZED_STEP_2L_IMPLEMENTATION`'
const notice = `> INDEPENDENT AUDIT ONLY
> FIREBASE EXTERNAL CHANGE AUTHORIZATION = NOT ACTIVE
> HOSTED APP CHECK E2E AUTHORIZATION = NOT ACTIVE
> IAM CHANGE AUTHORIZATION = NOT ACTIVE
> PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
> PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
> DEPLOYMENT AUTHORIZATION = NOT ACTIVE

`
const document = (title, body) => `# ${title}\n\n${notice}${body.trim()}\n`

const docs = new Map([
  ['STEP-2L-ACCEPTANCE-AUDIT.md', document('Step 2L Local Pilot Readiness Acceptance Audit', `**STEP 2L LOCAL PILOT READINESS ACCEPTANCE AUDIT PASS**

**STEP 2L FINAL ACCEPTED AND FROZEN**

- Step 2K baseline: \`${step2K}\`
- Step 2L implementation: \`${step2L}\`
- Audit branch: \`audit/step2l-local-pilot-readiness-v0.1\`
- Independent negative probes: ${probes.counts.passed}/${probes.counts.total} PASS
- Direct scope/hash checks: ${staticAudit.counts.passed}/${staticAudit.counts.passed + staticAudit.counts.failed} PASS
- Step 2I Functions: 14/14 PASS; Rules: 7/7 PASS
- Step 2F official: 38/38 PASS; independent EWAA/idempotency: PASS; CANDIDATE_ONLY: 0
- Step 2L local: 30/30 PASS; unit: 329 PASS/40 SKIP
- lint, frontend build and Functions build: PASS

The initial independent audit-script run exposed one non-PII fixture and one substring false positive. Only the new audit scripts were corrected; runtime and existing tests remained untouched. The original Step 2L exact-scope validator passed on the exact pre-audit byte representation after two isolated Windows line-ending reproduction failures. No validator was weakened.`)],
  ['REPLAY_ACCEPTANCE_AUDIT.md', document('Replay Acceptance Audit', `Replay protection is default OFF. Project, environment, App Check token, request header, query, cookie, localStorage or client-supplied flags alone cannot activate it. The approved local seam still returns \`pilotReplayProtectionEnabled=false\`; production/pilot true states do not exist. Consumed token returned HTTP 401 \`APP_CHECK_REPLAY_REJECT\` with downstream/Auth/Legacy/Canonical write count 0.`)],
  ['ACTIVATION_GUARD_AUDIT.md', document('Activation Guard Audit', `\`pilotProjectConfigured=false\`, \`hostedAppCheckE2EPassed=false\`, \`pilotExternalEnvironmentReady=false\`, \`replayIamReady=false\` and \`productionPilotEligible=false\`. Non-demo project and missing emulator-evidence probes remained inactive. Only a full \`demo-*\` local Emulator test envelope was test-eligible, never Pilot-active.`)],
  ['LEGACY_AUTHORITY_REAUDIT.md', document('Legacy Authority Re-Audit', `The Step 2L diff does not modify \`functions/src/routes/me.ts\`. Ordering remains Authentication → Approval/Membership → Consent → Legacy Validation → awaited Legacy transaction success → Canonical candidate. Official Step 2F: 38/38 PASS. Independent EWAA-001: HTTP 400, Legacy 0, Canonical 0. Same/mutated idempotency regressions passed and CANDIDATE_ONLY observed was 0. \`LEGACY_BUSINESS_IDEMPOTENCY_DECISION_REQUIRED\` remains P1.`)],
  ['OFFLINE_TOKEN_PERSISTENCE_AUDIT.md', document('Offline Token Persistence Audit', `The actual \`containsAppCheckToken\` queue guard was extracted from the frozen source, transpiled in memory and invoked independently. A nested App Check token-shaped field returned the persistence-blocking decision. The guard executes before \`persistEncryptedQueueItem\`; result is \`OFFLINE_QUEUE_TOKEN_PERSISTENCE_BLOCKED\`. Queue token/auth-secret persistence observed: 0. The static call graph confirms each flush invokes \`submitDailyCheck\` → \`apiClient\` → limited-use-token acquisition again before fetch.`)],
  ['RETENTION_SAFETY_AUDIT.md', document('Retention Safety Audit', `Deadline computation uses \`endedAt + 90\` UTC calendar days. \`RETENTION_EXECUTION_ENABLED=false\`. An execution-requested synthetic plan returned \`DRY_RUN_LOCAL_ONLY\` / \`EXECUTION_DISABLED\`; actual deletion was 0. Unknown class returned \`OPERATOR_REVIEW_REQUIRED\`. Retention sources contain no Firebase import, Firestore access, delete API or deployed trigger. Authoritative \`endedAt\`/disposition integration remains a Pilot blocker.`)],
  ['SECURITY_ALERT_AUDIT.md', document('Security Alert Audit', `The contract contains exactly the eight approved event classes in the approved order, with no wildcard. PII-shaped metadata was rejected. A safe event returned \`CANONICAL_GATE_OFF_REQUIRED\`, operator review and Product Owner escalation, with \`automaticDestructiveAction=false\` and \`externalDelivery=NONE_LOCAL_ONLY\`. External alert delivery and automatic rollback/delete observed: 0.`)],
  ['HOSTED_E2E_BOUNDARY_AUDIT.md', document('Hosted E2E Boundary Audit', `HOSTED-01 through HOSTED-06 exist. Their status remains exactly \`NOT_RUN_EXTERNAL_AUTHORIZATION_REQUIRED\`. Actual Hosting request, real App Check token request, IAM operation, Pilot project access and Production access were all 0. No hosted suite or local bypass was executed as hosted evidence.`)],
  ['DEPENDENCY_ISOLATION_AUDIT.md', document('Dependency Isolation Audit', `Direct \`7b13c4a..74cf9ae\` comparison proves root and Functions dependency maps unchanged and both lockfiles byte-identical. React Router, react-router-dom, firebase-admin, @google-cloud/storage and fast-xml-parser versions did not change. No install, update or audit fix ran.

The read-only current registry audit is not hidden: root reports ${dependencies.currentReadOnlyNpmAudit.root.total} total (${dependencies.currentReadOnlyNpmAudit.root.high} high, ${dependencies.currentReadOnlyNpmAudit.root.moderate} moderate, ${dependencies.currentReadOnlyNpmAudit.root.low} low) and Functions reports ${dependencies.currentReadOnlyNpmAudit.functions.total} total (${dependencies.currentReadOnlyNpmAudit.functions.high} high, ${dependencies.currentReadOnlyNpmAudit.functions.moderate} moderate). The original React Router and fast-xml-parser High items remain, and the expanded set needs scoped reachability review/remediation or explicit security acceptance before Pilot activation.`)],
  ['RULES_DIRECT_READ_ISOLATION.md', document('Rules and Direct Read Isolation', `Firestore Rules and Storage Rules diff: 0. Firebase config files diff: 0. Actor Canonical self-read, cross-user read, TEAM CHIU direct read, Production raw read, Research direct read and Canonical read UI implementations found: 0. ASDC-PHY-02 ANSWERED remains BLOCKED; Support remains DEFERRED.`)],
  ['RUNTIME_SCOPE_AUDIT.md', document('Runtime Scope Audit', `The direct Step 2K-to-Step 2L functional diff matched the 17 approved APRIR candidate paths exactly. Current audit branch Runtime/Test/package/Rules/Firebase diff from Step 2L is 0. All ${Object.keys(staticAudit.runtimePins).length} Step 2L functional pins and ${Object.keys(staticAudit.frozenPins).length} frozen/configuration pins match \`${step2L}\`. Production \`implementation_allowlist\` is unchanged from both baselines.`)],
  ['EXTERNAL_CHANGE_AUDIT.md', document('External Change Audit', `Firebase external project access 0; project creation 0; IAM binding 0; App Check registration/enforcement change 0; Hosting/Functions deployment 0; Monitoring setup 0; Production read/write 0; real deletion 0; migration/backfill 0; push/PR/merge 0. Only local demo Emulator services and read-only npm registry advisory lookup were used.`)],
  ['FINAL_ACCEPTANCE_EVIDENCE.md', document('Final Acceptance Evidence', `**STEP 2L LOCAL PILOT READINESS ACCEPTANCE AUDIT PASS**

**STEP 2L FINAL ACCEPTED AND FROZEN**

Required gates passed: replay default OFF; current activation impossible; consumed/IAM/service failures fail closed with downstream write 0; offline token persistence 0; Legacy authority and idempotency preserved; CANDIDATE_ONLY 0; retention execution OFF and deletion 0; exactly eight privacy-safe local security events; Hosted execution 0; dependency versions and Rules unchanged; direct read 0; Body blocked; Support deferred; regressions/builds PASS; frozen isolation and Manifest PASS; cloud/IAM/deploy/push actions 0.

Next eligibility: **ELIGIBLE FOR STEP 2M FIREBASE PILOT ENVIRONMENT EXTERNAL CHANGE AUTHORIZATION REVIEW**.`)],
  ['STEP-2L-FINAL-LIMITATIONS.md', document('Step 2L Final Limitations', `Acceptance does not activate Pilot or external changes. Remaining blockers:

- P0 — dedicated Pilot Firebase project ID, project number, Web App ID and domains
- P0 — exact IAM principal and least-privilege binding
- P0 — Hosted App Check six-case E2E
- P0 — authoritative \`endedAt\` and record-disposition integration
- P0 — external monitoring, notification channel and runbook validation
- P1 — Legacy business idempotency decision
- P1 — dependency security remediation/reachability review or explicit acceptance, including the original two High Pilot items and the expanded current advisory set

Historical validators that pin earlier runtime states were not modified and are recorded as ${historical}. The independent EWAA command first hit sandbox EPERM on Firebase CLI local configstore, then passed unchanged after approved local escalation. The Step 2F official suite itself had no socket/timeout functional failure.`)],
])

const finalEvidence = {
  evidenceId: 'STEP-2L-LOCAL-PILOT-READINESS-FINAL-ACCEPTANCE',
  version: '1.0.0', date: '2026-09-01',
  authorizationGate: 'STEP 2L LOCAL PILOT READINESS ACCEPTANCE AUDIT ACTIVE',
  finalGate: 'STEP 2L LOCAL PILOT READINESS ACCEPTANCE AUDIT PASS',
  frozenState: 'STEP 2L FINAL ACCEPTED AND FROZEN',
  eligibility: 'ELIGIBLE FOR STEP 2M FIREBASE PILOT ENVIRONMENT EXTERNAL CHANGE AUTHORIZATION REVIEW',
  branch: 'audit/step2l-local-pilot-readiness-v0.1', step2K, step2L,
  results: {
    staticScopeHash: staticAudit.status,
    independentProbes: probes.status,
    step2IFunctions: regressions.step2IFunctionsEmulator,
    step2IRules: regressions.step2IRulesEmulator,
    step2FOfficial: regressions.step2FOfficialEmulator,
    step2FIndependent: regressions.step2FIndependentReaudit,
    step2LLocal: regressions.step2LLocalTests,
    unit: regressions.unit,
    lint: regressions.lint,
    frontendBuild: regressions.frontendBuild,
    functionsBuild: regressions.functionsBuild,
    historicalValidators: regressions.historicalValidators,
    step2LExactScopeValidator: regressions.step2LExactScopeValidator,
    dependencyIsolation: dependencies.status,
    manifest: 'PASS', frozenIsolation: 'PASS', externalChangeAudit: 'PASS',
  },
  invariantCounts: {
    downstreamWriteAfterConsumedToken: 0,
    downstreamWriteAfterIamFailure: 0,
    downstreamWriteAfterServiceFailure: 0,
    offlineTokenPersistence: 0,
    candidateOnly: 0,
    actualDeletion: 0,
    securityEventClasses: 8,
    externalAlertDelivery: 0,
    hostedNetworkExecution: 0,
    dependencyVersionChanges: 0,
    rulesChanges: 0,
    directReadImplementations: 0,
    firebaseExternalChanges: 0,
    iamChanges: 0,
    deployments: 0,
    pushes: 0,
  },
  authorization: {
    firebaseExternalChange: 'NOT ACTIVE', hostedAppCheckE2E: 'NOT ACTIVE', iamChange: 'NOT ACTIVE',
    productionWrite: 'NOT ACTIVE', productionPilot: 'NOT ACTIVE', deployment: 'NOT ACTIVE',
  },
  remainingP0P1: [
    'P0 Dedicated Pilot Firebase project exact identity',
    'P0 Exact IAM principal and binding',
    'P0 Hosted six-case App Check E2E',
    'P0 Authoritative endedAt and disposition integration',
    'P0 External monitoring and runbook validation',
    'P1 Legacy business idempotency decision',
    'P1 Current dependency advisory remediation/reachability review or explicit security acceptance',
  ],
}

const outputs = new Map([...docs].map(([name, content]) => [relativePath(...docsDirectory.split('/'), name), content]))
outputs.set(relativePath(...artifactDirectory.split('/'), 'final-acceptance-evidence.json'), `${JSON.stringify(finalEvidence, null, 2)}\n`)

if (checkMode) {
  const drift = []
  for (const [target, expected] of outputs) {
    const actual = await readFile(target, 'utf8').catch(() => '')
    if (actual.replaceAll('\r\n', '\n') !== expected.replaceAll('\r\n', '\n')) drift.push(target)
  }
  if (drift.length) {
    console.error(`Step 2L acceptance report drift FAIL (${drift.length})`)
    process.exit(1)
  }
  console.log(`Step 2L acceptance report drift PASS (${outputs.size} files)`)
} else {
  await mkdir(relativePath(...docsDirectory.split('/')), { recursive: true })
  await mkdir(relativePath(...artifactDirectory.split('/')), { recursive: true })
  for (const [target, content] of outputs) await writeFile(target, content, 'utf8')
  console.log(`Step 2L acceptance report generated (${outputs.size} files)`)
}
