import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { bullets, docsDirectory, document, expectedDocs, loadAudit, relativePath, table } from './firebase-pilot-gate-b-audit-lib.mjs'

const audit = await loadAudit()
const check = process.argv.includes('--check')
const docs = new Map()
const authRows = Object.entries(audit.authorization).map(([authority, value]) => ({ authority, value }))

docs.set('GATE-B-ACCEPTANCE-AUDIT.md', document(audit, 'Gate B Pilot Base Environment Acceptance Audit', `## Authorization Gate

${table(authRows, ['authority', 'value'])}
## Target and Baseline

- Project: \`${audit.project.projectId}\` / \`${audit.project.projectNumber}\`
- Web App: \`${audit.firebaseApps.displayName}\` / \`${audit.firebaseApps.appId}\`
- Firestore: \`${audit.firestore.databaseId}\` / \`${audit.firestore.location}\`
- Branch: \`${audit.branch}\`
- Baseline: \`${audit.baseline}\`
- Parent audit commit: \`${audit.parentAuditCommit}\`
- Correction branch: \`${audit.correctionBranch}\`
- Correction authority: \`${audit.correctionAuthority}\`

## Result

- **${audit.finalGate.result}**
- Freeze declaration: **${audit.finalGate.freezeDeclaration}**
- Gate C0: **${audit.finalGate.gateC0Eligibility}**

All Gate B resource-state checks are consistent. HUMAN-APPROVAL-038 records successful revocation of the old CLI authorization and successful fresh authentication, so the sole prior blocker is closed.`))

docs.set('PROJECT_BILLING_AUDIT.md', document(audit, 'Project and Billing Audit', `${table([
  { field: 'projectId', value: audit.project.projectId },
  { field: 'projectNumber', value: audit.project.projectNumber },
  { field: 'lifecycleState', value: audit.project.lifecycleState },
  { field: 'Firebase project', value: audit.project.firebaseProject },
  { field: 'billingEnabled', value: audit.project.billingEnabled },
  { field: 'billingAccountName', value: audit.project.billingAccountName },
], ['field', 'value'])}
Billing was read without changing the project. The target-quota request returned API-disabled; the same billingInfo resource was successfully read using the existing CLI consumer project. No billing link was changed.`))

docs.set('FIREBASE_APP_AUDIT.md', document(audit, 'Firebase App Audit', `${table([
  { field: 'total', value: audit.firebaseApps.total },
  { field: 'WEB', value: audit.firebaseApps.web },
  { field: 'iOS', value: audit.firebaseApps.ios },
  { field: 'Android', value: audit.firebaseApps.android },
  { field: 'displayName', value: audit.firebaseApps.displayName },
  { field: 'appId', value: audit.firebaseApps.appId },
], ['field', 'value'])}
Exactly one Firebase app exists and it is the approved Web app. No app registration was performed by this audit.`))

docs.set('FIRESTORE_AUDIT.md', document(audit, 'Firestore Audit', `${table([
  { field: 'databaseCount', value: audit.firestore.databaseCount },
  { field: 'databaseId', value: audit.firestore.databaseId },
  { field: 'location', value: audit.firestore.location },
  { field: 'edition', value: audit.firestore.edition },
  { field: 'type', value: audit.firestore.type },
  { field: 'deleteProtection', value: audit.firestore.deleteProtection },
  { field: 'rootCollectionCount', value: audit.firestore.rootCollectionCount },
  { field: 'pilotApplicationDocumentCount', value: audit.firestore.pilotApplicationDocumentCount },
], ['field', 'value'])}
${audit.firestore.documentCountEvidence}`))

docs.set('AUTHENTICATION_AUDIT.md', document(audit, 'Authentication Audit', `${table([
  { field: 'subtype', value: audit.authentication.subtype },
  { field: 'emailEnabled', value: audit.authentication.emailEnabled },
  { field: 'passwordRequired', value: audit.authentication.passwordRequired },
  { field: 'phoneEnabled', value: audit.authentication.phoneEnabled },
  { field: 'anonymousEnabled', value: audit.authentication.anonymousEnabled },
  { field: 'enabled default providers', value: audit.authentication.enabledDefaultSupportedProviders },
  { field: 'enabled OAuth providers', value: audit.authentication.enabledOauthProviders },
  { field: 'enabled SAML providers', value: audit.authentication.enabledSamlProviders },
], ['field', 'value'])}
Only Email/Password is enabled. No unapproved default, OAuth, SAML, phone, or anonymous provider was found.`))

docs.set('FUNCTIONS_HOSTING_AUDIT.md', document(audit, 'Functions and Hosting Audit', `## Functions

${table([
  { field: 'deployedCount', value: audit.functions.deployedCount },
  { field: 'classification', value: audit.functions.classification },
  { field: 'Cloud Functions API', value: audit.functions.cloudFunctionsApiState },
  { field: 'Cloud Run API', value: audit.functions.cloudRunApiState },
], ['field', 'value'])}
${audit.functions.interpretation}

## Hosting

${table([
  { field: 'siteResourceExists', value: audit.hosting.siteResourceExists },
  { field: 'siteId', value: audit.hosting.siteId },
  { field: 'liveChannelExists', value: audit.hosting.liveChannelExists },
  { field: 'liveReleaseName', value: audit.hosting.liveReleaseName },
  { field: 'productionReleaseCount', value: audit.hosting.productionReleaseCount },
  { field: 'versionCount', value: audit.hosting.versionCount },
  { field: 'Gate B intentional deployments', value: audit.hosting.gateBIntentionalDeploymentCount },
], ['field', 'value'])}
The Firebase-managed site resource and live channel exist, but there is no Hosting version or production release. Site existence is not treated as deployment.`))

docs.set('APP_CHECK_IAM_BOUNDARY_AUDIT.md', document(audit, 'App Check and IAM Boundary Audit', `## App Check

${table([
  { field: 'API state', value: audit.appCheck.apiState },
  { field: 'enforcementActive', value: audit.appCheck.enforcementActive },
  { field: 'providerRegistered', value: audit.appCheck.providerRegistered },
  { field: 'reCAPTCHA Enterprise key configured', value: audit.appCheck.recaptchaEnterpriseCloudKeyConfigured },
  { field: 'classification', value: audit.appCheck.classification },
], ['field', 'value'])}
## IAM

${table([
  { field: 'targetRole', value: audit.iam.targetRole },
  { field: 'custom target binding count', value: audit.iam.customTargetBindingCount },
  { field: 'custom target member count', value: audit.iam.customTargetMemberCount },
  { field: 'Firebase-managed service-account binding count', value: audit.iam.firebaseManagedServiceAccountBindingCount },
], ['field', 'value'])}
Firebase-managed service-account bindings were counted separately. No member identity was persisted in audit evidence.`))

docs.set('LOCAL_PILOT_ENVIRONMENT_AUDIT.md', document(audit, 'Local Pilot Environment Audit', `${table([
  { check: '.env.development projectId = team-chiu-os', result: audit.localPilotEnvironment.developmentProjectIdExact },
  { check: '.env.production projectId = team-chiu-os', result: audit.localPilotEnvironment.productionProjectIdExact },
  { check: '.env.pilot projectId exact', result: audit.localPilotEnvironment.pilotProjectIdExact },
  { check: '.env.pilot appId exact', result: audit.localPilotEnvironment.pilotAppIdExact },
  { check: '.env.pilot Git ignored', result: audit.localPilotEnvironment.pilotEnvGitIgnored },
  { check: 'tsc -b', result: audit.localPilotEnvironment.tscBuild },
  { check: 'vite build --mode pilot', result: audit.localPilotEnvironment.vitePilotBuild },
], ['check', 'result'])}
Only presence, exact comparisons, ignore state, and SHA-256 evidence were recorded. The environment file contents and credentials were not copied into the repository.`))

docs.set('DEFAULT_TARGET_SAFETY_AUDIT.md', document(audit, 'Default Target Safety Audit', `${table([
  { field: 'gcloud command', value: audit.defaultTargetSafety.gcloudCommand },
  { field: 'CLOUDSDK_CORE_PROJECT override present', value: audit.defaultTargetSafety.cloudSdkProjectEnvironmentOverridePresent },
  { field: 'active config project configured', value: audit.defaultTargetSafety.gcloudActiveProjectConfigured },
  { field: 'Pilot is gcloud default', value: audit.defaultTargetSafety.pilotIsGcloudDefault },
  { field: '.firebaserc default', value: audit.defaultTargetSafety.firebaseDefaultProject },
  { field: '.firebaserc production', value: audit.defaultTargetSafety.firebaseProductionProject },
  { field: 'Pilot replaced Firebase default', value: audit.defaultTargetSafety.pilotReplacedFirebaseDefault },
  { field: '.firebaserc baseline diff', value: audit.defaultTargetSafety.firebasercDiffFromBaseline },
], ['field', 'value'])}
Because the gcloud executable is unavailable, the exact command could not run. Direct inspection found no Cloud SDK project environment override and no project in the active configuration. The Pilot project did not replace any default target.`))

docs.set('FROZEN_ISOLATION_AUDIT.md', document(audit, 'Frozen Isolation Audit', `${table(Object.entries(audit.frozenIsolation).map(([surface, diff]) => ({ surface, diff })), ['surface', 'diff'])}
Baseline comparison found no unauthorized functional change in Runtime, Functions source, Rules, UI, Firebase config, dependencies, Step 2L frozen sources, or the corrected Step 2M governance package. Existing unrelated dirty files under \`.env.example\`, \`functions/lib/**\`, \`.agents/**\`, and \`agency-agents/**\` remain unstaged.`))

docs.set('ENTERPRISE_READINESS_EVIDENCE.md', document(audit, 'Enterprise Readiness Evidence', `${table(Object.entries(audit.enterpriseReadiness).map(([field, value]) => ({ field, value })), ['field', 'value'])}
Official Firebase documentation checked on ${audit.enterpriseReadiness.officialDocumentationCheckedOn} states that reCAPTCHA Enterprise is recommended for new Web integrations, supports \`ReCaptchaEnterpriseProvider\`, and retains \`getLimitedUseToken\` for non-Firebase backends protected by replay protection. No provider code or cloud provider configuration was changed.`))

docs.set('CREDENTIAL_REMEDIATION_EVIDENCE.md', document(audit, 'Credential Remediation Evidence', `## Product Owner Evidence

${table([
  { check: 'credential incident detected', result: audit.credentialRemediation.incidentDetected },
  { check: 'remediation completed', result: audit.credentialRemediation.remediationCompleted },
  { check: 'manual logout succeeded', result: audit.credentialRemediation.manualLogoutSucceeded },
  { check: 'authorized accounts immediately after logout', result: audit.credentialRemediation.postLogoutAuthorizedAccountCount },
  { check: 'old authorization revoked', result: audit.credentialRemediation.oldAuthorizationRevoked },
  { check: 'fresh login succeeded', result: audit.credentialRemediation.freshLoginSucceeded },
  { check: 'fresh authentication verified', result: audit.credentialRemediation.freshAuthenticationVerified },
  { check: 'account identity', result: audit.credentialRemediation.accountIdentity },
  { check: 'Gemini in Firebase declined', result: audit.credentialRemediation.geminiInFirebaseDeclined },
  { check: 'CLI usage/error reporting declined', result: audit.credentialRemediation.cliUsageAndErrorReportingDeclined },
  { check: 'credential persistence', result: audit.credentialRemediation.credentialValuePersistence },
], ['check', 'result'])}
## Disposition

- **CREDENTIAL INCIDENT REMEDIATION = PASS**
- **OLD FIREBASE CLI AUTHORIZATION = REVOKED**
- **FRESH FIREBASE CLI AUTHENTICATION = VERIFIED**
- **CREDENTIAL VALUE PERSISTENCE = 0**

This evidence records only the Product Owner-approved disposition. No secret value, authorization response, callback content, or credential structure was inspected or persisted by this correction.`))

docs.set('GATE-B-LIMITATIONS.md', document(audit, 'Gate B Limitations', `## Limitations

${bullets(audit.limitations)}

## Credential Safety

- Gate B credential values persisted: **${audit.credentialSafety.credentialValuesPersistedInGateBFiles}**
- Gate B script printed credentials: **${audit.credentialSafety.credentialValuesPrintedByGateBScript}**
- Prior Gate A1 incident: **${audit.credentialSafety.priorGateA1CredentialStdoutIncident}**
- Remediation evidence present: **${audit.credentialSafety.remediationEvidencePresent}**

Remediation disposition: **${audit.credentialSafety.requiredRemediation}**.`))

docs.set('FINAL_ACCEPTANCE_EVIDENCE.md', document(audit, 'Final Acceptance Evidence', `## Approval Inventory

${table(audit.approvalInventory, ['id', 'exists', 'status'])}
## Gate B Recheck

${table(Object.entries(audit.gateBRecheck).map(([check, result]) => ({ check, result })), ['check', 'result'])}
## Validation

${table(Object.entries(audit.validation).map(([check, result]) => ({ check, result })), ['check', 'result'])}
## Zero Mutation

${table(Object.entries(audit.zeroMutationProof).map(([operation, count]) => ({ operation, count })), ['operation', 'count'])}
## Final Gate

- **${audit.finalGate.result}**
- **${audit.finalGate.freezeDeclaration}**
- **${audit.finalGate.gateC0Eligibility}**

Remaining blocker count: **${audit.finalGate.blockers.length}**

The previous credential-remediation blocker is closed by HUMAN-APPROVAL-038, and no other Gate B blocker was found in the current recheck.`))

if (docs.size !== expectedDocs.length || expectedDocs.some(name => !docs.has(name))) throw new Error('EXPECTED_DOCUMENT_SET_MISMATCH')

async function emit(name, content) {
  const target = relativePath(...docsDirectory.split('/'), name)
  const normalized = content.endsWith('\n') ? content : `${content}\n`
  if (check) {
    const current = await readFile(target, 'utf8').catch(() => null)
    if (current?.replaceAll('\r\n', '\n') !== normalized.replaceAll('\r\n', '\n')) throw new Error(`DRIFT:${name}`)
    return
  }
  await mkdir(path.dirname(target), { recursive: true })
  await writeFile(target, normalized, 'utf8')
}

for (const [name, content] of docs) await emit(name, content)
console.log(check ? `Gate B report drift PASS (${docs.size} files)` : `Gate B reports generated (${docs.size} files)`)
