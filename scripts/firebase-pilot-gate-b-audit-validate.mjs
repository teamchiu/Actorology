import { readFile } from 'node:fs/promises'
import { approvalPaths, artifactPath, baseline, branch, docsDirectory, expectedDocs, git, loadAudit, readJson, registryPaths, relativePath, sha256File } from './firebase-pilot-gate-b-audit-lib.mjs'

const audit = await loadAudit()
const errors = []
const check = (condition, code) => { if (!condition) errors.push(code) }

check(audit.auditId === 'GATE-B-ACCEPTANCE-001' && audit.authority === 'HUMAN-APPROVAL-037', 'AUDIT_IDENTITY')
check(audit.parentAuditCommit === baseline && audit.correctionBranch === branch && audit.correctionAuthority === 'HUMAN-APPROVAL-038' && audit.mode === 'AUDIT_ONLY_READ_ONLY_CLOUD', 'CORRECTION_BRANCH_BASELINE_MODE')
check(audit.approvalInventory.length === 8 && audit.approvalInventory.every(item => item.exists && ['ACTIVE', 'APPROVED'].includes(item.status)), 'APPROVAL_INVENTORY')
check(audit.project.projectId === 'actorlogy-pilot-kr-01' && audit.project.projectNumber === '157749312265' && audit.project.lifecycleState === 'ACTIVE', 'PROJECT_IDENTITY')
check(audit.project.firebaseProject === true && audit.project.billingEnabled === true && audit.project.billingAccountName === 'billingAccounts/016FC3-4ADC85-03BB09', 'FIREBASE_BILLING')
check(audit.firebaseApps.total === 1 && audit.firebaseApps.web === 1 && audit.firebaseApps.ios === 0 && audit.firebaseApps.android === 0, 'APP_COUNTS')
check(audit.firebaseApps.displayName === 'Actorlogy Pilot Web' && audit.firebaseApps.appId === '1:157749312265:web:4a1035e9f5fb5dda9c31d8' && audit.firebaseApps.platform === 'WEB', 'WEB_APP')
check(audit.firestore.databaseCount === 1 && audit.firestore.databaseId === '(default)' && audit.firestore.location === 'asia-northeast3', 'FIRESTORE_IDENTITY')
check(audit.firestore.edition === 'STANDARD' && audit.firestore.type === 'FIRESTORE_NATIVE' && audit.firestore.deleteProtection === 'DELETE_PROTECTION_ENABLED', 'FIRESTORE_PROPERTIES')
check(audit.firestore.rootCollectionCount === 0 && audit.firestore.pilotApplicationDocumentCount === 0, 'FIRESTORE_EMPTY')
check(audit.authentication.subtype === 'IDENTITY_PLATFORM' && audit.authentication.emailEnabled === true && audit.authentication.passwordRequired === true, 'AUTH_EMAIL')
check(audit.authentication.phoneEnabled === false && audit.authentication.anonymousEnabled === false, 'AUTH_UNAPPROVED_BUILTINS')
check(['enabledDefaultSupportedProviders', 'enabledOauthProviders', 'enabledSamlProviders'].every(key => audit.authentication[key].length === 0), 'AUTH_UNAPPROVED_PROVIDERS')
check(audit.authentication.userCount === 0 && audit.authentication.userCountExact === true, 'AUTH_USERS')
check(audit.functions.deployedCount === 0 && audit.functions.cloudFunctionsApiState === 'DISABLED' && audit.functions.cloudRunApiState === 'DISABLED', 'FUNCTIONS_ZERO')
check(audit.hosting.siteResourceExists === true && audit.hosting.productionReleaseCount === 0 && audit.hosting.versionCount === 0 && audit.hosting.gateBIntentionalDeploymentCount === 0, 'HOSTING_ZERO_DEPLOYMENT')
check(audit.appCheck.apiState === 'DISABLED' && audit.appCheck.enforcementActive === false && audit.appCheck.providerRegistered === false, 'APP_CHECK_INACTIVE')
check(audit.iam.customTargetBindingCount === 0 && audit.iam.customTargetMemberCount === 0 && audit.iam.memberIdentitiesPersisted === false, 'IAM_BOUNDARY')
check(Object.values(audit.authorization).filter(value => value === true).length === 2 && Object.entries(audit.authorization).filter(([key]) => !key.startsWith('readOnly') && key !== 'auditEvidenceChangesAuthorized').every(([, value]) => value === false), 'AUTHORITY_BOUNDARY')
check(Object.values(audit.zeroMutationProof).every(value => value === 0), 'ZERO_MUTATION')
check(Object.values(audit.frozenIsolation).every(value => value === 0), 'FROZEN_ISOLATION_ARTIFACT')
check(audit.enterpriseReadiness.firebaseSdkVersion === '12.11.0' && audit.enterpriseReadiness.reCaptchaEnterpriseProviderAvailable === true && audit.enterpriseReadiness.getLimitedUseTokenAvailable === true, 'ENTERPRISE_SDK')
check(Object.entries(audit.gateBRecheck).filter(([key]) => !['observedAt', 'pilotBuildIdentity', 'cloudMutationCount'].includes(key)).every(([, value]) => value === true), 'GATE_B_RECHECK')
check(audit.gateBRecheck.pilotBuildIdentity === 'PASS' && audit.gateBRecheck.cloudMutationCount === 0, 'GATE_B_RECHECK_BUILD_AND_MUTATION')
check(audit.localPilotEnvironment.developmentProjectIdExact && audit.localPilotEnvironment.productionProjectIdExact && audit.localPilotEnvironment.pilotProjectIdExact && audit.localPilotEnvironment.pilotAppIdExact, 'LOCAL_ENV_IDENTITY')
check(audit.localPilotEnvironment.pilotEnvGitIgnored && audit.localPilotEnvironment.distPilotProjectIdEmbedded && !audit.localPilotEnvironment.distTeamChiuOsEmbedded, 'PILOT_BUILD_IDENTITY')
check(!audit.defaultTargetSafety.pilotIsGcloudDefault && !audit.defaultTargetSafety.pilotReplacedFirebaseDefault && audit.defaultTargetSafety.firebasercDiffFromBaseline === 0, 'DEFAULT_TARGET_SAFETY')
check(audit.credentialRemediation.incidentDetected === true && audit.credentialRemediation.remediationCompleted === true, 'CREDENTIAL_REMEDIATION')
check(audit.credentialRemediation.manualLogoutSucceeded === true && audit.credentialRemediation.postLogoutAuthorizedAccountCount === 0 && audit.credentialRemediation.oldAuthorizationRevoked === true, 'OLD_AUTHORIZATION_REVOKED')
check(audit.credentialRemediation.freshLoginSucceeded === true && audit.credentialRemediation.freshAuthenticationVerified === true && audit.credentialRemediation.accountIdentity === 'APPROVED_PRODUCT_OWNER_ACCOUNT_MATCHED', 'FRESH_AUTHENTICATION')
check(audit.credentialRemediation.credentialValuePersistence === 0 && audit.credentialRemediation.independentCredentialValueInspectionPerformed === false, 'CREDENTIAL_PERSISTENCE')
check(audit.credentialSafety.priorGateA1CredentialStdoutIncident === true && audit.credentialSafety.remediationEvidencePresent === true && audit.credentialSafety.requiredRemediation === 'COMPLETED_BY_PRODUCT_OWNER', 'CREDENTIAL_INCIDENT_TRUTHFULNESS')
check(audit.finalGate.gateB === 'PASS' && audit.finalGate.result === 'GATE B PILOT BASE ENVIRONMENT ACCEPTANCE AUDIT PASS' && audit.finalGate.freezeDeclaration === 'GATE B FINAL ACCEPTED AND FROZEN' && audit.finalGate.gateC0Eligibility.startsWith('ELIGIBLE') && audit.finalGate.blockers.length === 0, 'FINAL_GATE')

for (const itemPath of approvalPaths) {
  const content = await readFile(relativePath(...itemPath.split('/')), 'utf8').catch(() => '')
  check(/Status: (ACTIVE|APPROVED)/.test(content), `APPROVAL_ACTIVE_OR_APPROVED:${itemPath}`)
}

const parseEnv = async itemPath => Object.fromEntries((await readFile(relativePath(itemPath), 'utf8')).split(/\r?\n/).filter(line => /^VITE_FIREBASE_(PROJECT_ID|APP_ID)=/.test(line)).map(line => {
  const index = line.indexOf('=')
  return [line.slice(0, index), line.slice(index + 1).trim().replace(/^['\"]|['\"]$/g, '')]
}))
const development = await parseEnv('.env.development')
const production = await parseEnv('.env.production')
const pilot = await parseEnv('.env.pilot')
check(development.VITE_FIREBASE_PROJECT_ID === 'team-chiu-os', 'DEVELOPMENT_PROJECT')
check(production.VITE_FIREBASE_PROJECT_ID === 'team-chiu-os', 'PRODUCTION_PROJECT')
check(pilot.VITE_FIREBASE_PROJECT_ID === 'actorlogy-pilot-kr-01' && pilot.VITE_FIREBASE_APP_ID === '1:157749312265:web:4a1035e9f5fb5dda9c31d8', 'PILOT_ENV')
check(await sha256File('.env.pilot') === audit.localPilotEnvironment.pilotEnvSha256, 'PILOT_ENV_HASH')
check((await git(['check-ignore', '.env.pilot']).catch(() => '')) === '.env.pilot', 'PILOT_ENV_NOT_IGNORED')

const protectedPaths = ['src', 'functions/src', 'firestore.rules', 'storage.rules', 'firebase.json', '.firebaserc', 'package.json', 'package-lock.json', 'functions/package.json', 'functions/package-lock.json', 'shared', 'docs/actorlogy/firebase-pilot-external-change-review', 'docs/actorlogy/firebase-pilot-gate-a']
check(await git(['diff', '--name-only', baseline, '--', ...protectedPaths]) === '', 'PROTECTED_DIFF')

const manifest = await readJson('docs/actorlogy/spec-manifest.json')
const baselineManifest = JSON.parse(await git(['show', `${baseline}:docs/actorlogy/spec-manifest.json`]))
check(JSON.stringify(manifest.implementation_allowlist) === JSON.stringify(baselineManifest.implementation_allowlist), 'IMPLEMENTATION_ALLOWLIST_CHANGED')
const paths = manifest.document_registry.map(item => item.path)
const ids = manifest.document_registry.map(item => item.document_id)
check(new Set(paths).size === paths.length && new Set(ids).size === ids.length, 'MANIFEST_DUPLICATE_ID_OR_PATH')
check(paths.every(itemPath => !/^(?:[A-Za-z]:[\\/]|[\\/]{1,2})/.test(itemPath)), 'MANIFEST_ABSOLUTE_PATH')
check(registryPaths().every(itemPath => paths.includes(itemPath)), `MANIFEST_COVERAGE:${registryPaths().filter(itemPath => !paths.includes(itemPath)).join(',')}`)
check(manifest.document_registry.filter(item => registryPaths().includes(item.path)).every(item => item.implementation_authority === false && item.real_data_authorized === false), 'GATE_B_MANIFEST_AUTHORITY')
for (const entry of manifest.document_registry) {
  try { check(entry.sha256 === await sha256File(entry.path), `MANIFEST_INTEGRITY:${entry.path}`) } catch { errors.push(`MANIFEST_MISSING:${entry.path}`) }
}

for (const itemPath of [artifactPath, ...expectedDocs.map(name => `${docsDirectory}/${name}`)]) {
  const content = await readFile(relativePath(...itemPath.split('/')), 'utf8')
  const forbidden = ['refresh' + '_token', 'access' + '_token', 'id' + '_token', 'ya' + '29.', 'authorization code', 'credential object', 'oauth token body']
  check(forbidden.every(pattern => !content.toLowerCase().includes(pattern.toLowerCase())), `CREDENTIAL_LITERAL:${itemPath}`)
}

const approval038 = await readFile(relativePath(...approvalPaths.at(-1).split('/')), 'utf8')
check(approval038.includes('HUMAN-APPROVAL-038') && approval038.includes('4b662594dc4aea97430d8afcf2eabba79bdee5a3'), 'HUMAN_APPROVAL_038_PARENT')
check(approval038.includes('firebase login:list confirmed no authorized accounts') && approval038.includes('Fresh login completed successfully'), 'HUMAN_APPROVAL_038_REMEDIATION')

const override = await readFile(relativePath('AGENTS.override.md'), 'utf8')
const handoff = await readFile(relativePath('docs', 'actorlogy', 'CODEX_HANDOFF.md'), 'utf8')
check(override.includes('ACTORLOGY_GATE_B_PILOT_BASE_ENVIRONMENT_ACCEPTANCE_AUDIT_OVERRIDE'), 'OVERRIDE_MARKER')
check(handoff.includes('ACTORLOGY_GATE_B_PILOT_BASE_ENVIRONMENT_ACCEPTANCE_AUDIT_HANDOFF'), 'HANDOFF_MARKER')

if (errors.length) {
  errors.forEach(error => console.error(`FAIL: ${error}`))
  console.error(`Gate B acceptance validator FAIL (${errors.length} failures)`)
  process.exitCode = 1
} else {
  console.log('Gate B repository evidence validator PASS')
  console.log('Project/Billing/Firebase App/Firestore/Auth/Functions/Hosting/App Check/IAM evidence PASS')
  console.log('Local Pilot identity/default target/frozen isolation/Manifest integrity PASS')
  console.log(`Final gate: ${audit.finalGate.result}`)
}
