import { createHash } from 'node:crypto'
import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const artifactPath = 'artifacts/firebase-pilot-gate-a/gate-a1-cloud-identity-discovery.v0.1.json'
export const docsDirectory = 'docs/actorlogy/firebase-pilot-gate-a'
export const expectedDocs = [
  'GATE-A1-CLOUD-IDENTITY-DISCOVERY.md',
  'PROJECT_IDENTITY_DECISION.md',
  'ORGANIZATION_DISCOVERY.md',
  'BILLING_DISCOVERY.md',
  'CREATION_PRINCIPAL_DISCOVERY.md',
  'PROJECT_ID_AVAILABILITY_STATUS.md',
  'GATE-A1-ZERO-MUTATION-EVIDENCE.md',
  'GATE-A1-LIMITATIONS.md',
]

export const relativePath = (...parts) => path.join(root, ...parts)
export const readJson = async relative => JSON.parse(await readFile(relativePath(...relative.split('/')), 'utf8'))
export const loadDiscovery = () => readJson(artifactPath)
export const sha256Bytes = bytes => createHash('sha256').update(bytes).digest('hex')
export const sha256File = async relative => sha256Bytes(await readFile(relativePath(...relative.split('/'))))
export const scalar = value => Array.isArray(value) ? value.join('; ') : value && typeof value === 'object' ? JSON.stringify(value) : String(value ?? '')
export const table = (rows, columns) => {
  const safe = value => scalar(value).replaceAll('|', '\\|').replaceAll('\n', ' ')
  return `| ${columns.join(' | ')} |\n| ${columns.map(() => '---').join(' | ')} |\n${rows.map(row => `| ${columns.map(column => safe(row[column])).join(' | ')} |`).join('\n')}\n`
}
export const bullets = values => values.map(value => `- ${scalar(value)}`).join('\n')
export const document = (discovery, title, body) => `# ${title}\n\n` +
  `${discovery.discoveryId} / ${discovery.version} / ${discovery.authority}\n\n` +
  `Status: **${discovery.status}**\n\n` +
  `Discovery date: ${discovery.discoveryDate}\n\n` +
  `> EXTERNAL READ ONLY. Project/resource creation, billing link, IAM/App Check change, deployment, and Production data access remain prohibited.\n\n${body.trim()}\n`

export async function git(args) {
  const { stdout } = await execFileAsync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 })
  return stdout.replaceAll('\r\n', '\n').trim()
}

export async function validateDiscovery(discovery) {
  const errors = []
  const check = (condition, code) => { if (!condition) errors.push(code) }
  const baseline = '0701180792dd3df2d1733ccb0611d50eead52018'
  check(discovery.discoveryId === 'GATE-A1-001' && discovery.version === 'GATE-A1-0.1-DRAFT' && discovery.authority === 'HUMAN-APPROVAL-029', 'IDENTITY')
  check(discovery.baseline === baseline && discovery.branch === 'review/gate-a1-cloud-identity-discovery-v0.1' && discovery.mode === 'EXTERNAL_READ_ONLY', 'BASELINE_BRANCH_MODE')
  check(discovery.productOwnerDecision.projectDisplayName === 'Actorlogy Pilot KR 01' && discovery.productOwnerDecision.projectId === 'actorlogy-pilot-kr-01' && discovery.productOwnerDecision.environment === 'PILOT' && discovery.productOwnerDecision.client === 'WEB_PWA_ONLY' && discovery.productOwnerDecision.functionsRegion === 'asia-northeast3', 'PRODUCT_OWNER_DECISION')
  check(discovery.productOwnerDecision.automaticAlternateIdSelectionAllowed === false && discovery.productOwnerDecision.idConflictAction === 'STOP_PRODUCT_OWNER_NEW_ID_DECISION_REQUIRED', 'NO_AUTOMATIC_PROJECT_ID')
  check(discovery.authorization.externalCloudIdentityDiscoveryAuthorized === true && discovery.authorization.readOnlyGoogleCloudAccountDiscoveryAuthorized === true && discovery.authorization.readOnlyFirebaseAccountDiscoveryAuthorized === true, 'READ_ONLY_AUTHORITY')
  check(Object.entries(discovery.authorization).filter(([key]) => !key.startsWith('externalCloud') && !key.startsWith('readOnly')).every(([,value]) => value === false), 'MUTATION_AUTHORITY_NOT_FALSE')
  check(discovery.tools.gcloud.availability === 'MISSING_TOOL' && discovery.tools.gcloud.installedByThisTask === false, 'GCLOUD_MISSING_TOOL')
  check(discovery.tools.firebase.version === '15.24.0' && discovery.tools.firebase.installedByThisTask === false, 'FIREBASE_VERSION')
  check(discovery.accounts.activeGoogleAccount.status === 'ACCESS_UNRESOLVED' && discovery.organizationDiscovery.classification === 'ACCESS_UNRESOLVED' && discovery.billingDiscovery.classification === 'BILLING_ACCESS_UNRESOLVED', 'GCLOUD_DISCOVERY_BLOCKERS')
  check(discovery.accounts.firebaseLoginAccount.email === 'dr.golf79@gmail.com' && discovery.accounts.firebaseLoginAccount.status === 'AUTHENTICATED', 'FIREBASE_LOGIN_ACCOUNT')
  check(discovery.accessibleProjects.firebaseProjects.length === 3 && discovery.accessibleProjects.firebaseProjects.some(project => project.projectId === 'team-chiu-os' && project.pilotAuthority === 'NONE'), 'ACCESSIBLE_PROJECTS_AND_LEGACY_AUTHORITY')
  check(discovery.candidateProject.projectId === 'actorlogy-pilot-kr-01' && discovery.candidateProject.firebaseVisibleListStatus === 'NOT_VISIBLE_IN_FIREBASE_PROJECT_LIST' && discovery.candidateProject.globalAvailability === 'UNVERIFIED' && discovery.candidateProject.created === false, 'CANDIDATE_PROJECT_STATUS')
  check(discovery.creationPrincipalCandidate.status === 'CREATION_PRINCIPAL_CANDIDATE' && discovery.creationPrincipalCandidate.projectCreatorPermission === 'UNVERIFIED' && discovery.creationPrincipalCandidate.permissionInferenceAllowed === false, 'CREATION_PRINCIPAL_CANDIDATE')
  check(Object.values(discovery.zeroMutationProof).every(value => value === 0), 'ZERO_MUTATION')
  check(discovery.credentialSafety.credentialValuesPersistedInRepository === false && discovery.credentialSafety.credentialValuesCopiedToDocuments === false && discovery.credentialSafety.unexpectedCliStdoutExposureOccurred === true && discovery.credentialSafety.remediationPerformed === false, 'CREDENTIAL_SAFETY_INCIDENT_TRUTHFULNESS')
  check(discovery.finalGate.gateA1 === 'BLOCKED' && discovery.finalGate.gateA2Eligibility === 'NOT ELIGIBLE FOR GATE-A2 PROJECT-CREATION AUTHORIZATION', 'FINAL_GATE')

  const runtimePaths = ['src', 'functions/src']
  const rulesPaths = ['firestore.rules', 'storage.rules']
  const uiPaths = ['src']
  const firebaseConfigPaths = ['firebase.json', '.firebaserc']
  check(await git(['diff','--name-only',baseline,'--',...runtimePaths]) === '', 'RUNTIME_DIFF')
  check(await git(['diff','--name-only',baseline,'--',...rulesPaths]) === '', 'RULES_DIFF')
  check(await git(['diff','--name-only',baseline,'--',...uiPaths]) === '', 'UI_DIFF')
  check(await git(['diff','--name-only',baseline,'--',...firebaseConfigPaths]) === '', 'FIREBASE_CONFIG_DIFF')

  const manifest = await readJson('docs/actorlogy/spec-manifest.json')
  const baselineManifest = JSON.parse(await git(['show',`${baseline}:docs/actorlogy/spec-manifest.json`]))
  check(JSON.stringify(manifest.implementation_allowlist) === JSON.stringify(baselineManifest.implementation_allowlist), 'PRODUCTION_IMPLEMENTATION_ALLOWLIST_CHANGED')
  const paths = manifest.document_registry.map(item => item.path)
  const ids = manifest.document_registry.map(item => item.document_id)
  check(new Set(paths).size === paths.length && new Set(ids).size === ids.length, 'MANIFEST_DUPLICATE_ID_OR_PATH')
  const required = [
    'docs/actorlogy/HUMAN-APPROVAL-029_v1.0.0_Gate-A1-Pilot-Cloud-Identity-Discovery.md',
    artifactPath,
    ...expectedDocs.map(name => `${docsDirectory}/${name}`),
    'scripts/firebase-pilot-gate-a-lib.mjs',
    'scripts/firebase-pilot-gate-a-report.mjs',
    'scripts/firebase-pilot-gate-a-validate.mjs',
    'scripts/firebase-pilot-gate-a-scope.mjs',
    'scripts/firebase-pilot-gate-a-manifest.mjs',
  ]
  check(required.every(item => paths.includes(item)), `MANIFEST_COVERAGE:${required.filter(item => !paths.includes(item)).join(',')}`)
  for (const entry of manifest.document_registry) {
    try { check(entry.sha256 === await sha256File(entry.path), `MANIFEST_INTEGRITY:${entry.path}`) } catch { errors.push(`MANIFEST_MISSING:${entry.path}`) }
  }
  for (const itemPath of [artifactPath, ...expectedDocs.map(name => `${docsDirectory}/${name}`)]) {
    const content = await readFile(relativePath(...itemPath.split('/')), 'utf8')
    const forbidden = ['ya' + '29.', '1' + '//', 'refresh' + '_token', 'access' + '_token', 'id' + '_token']
    check(forbidden.every(pattern => !content.includes(pattern)), `CREDENTIAL_LITERAL:${itemPath}`)
  }
  const approval = await readFile(relativePath('docs','actorlogy','HUMAN-APPROVAL-029_v1.0.0_Gate-A1-Pilot-Cloud-Identity-Discovery.md'),'utf8')
  const override = await readFile(relativePath('AGENTS.override.md'),'utf8')
  const handoff = await readFile(relativePath('docs','actorlogy','CODEX_HANDOFF.md'),'utf8')
  check(approval.includes('HUMAN-APPROVAL-029') && approval.includes('ACTIVE'), 'HUMAN_APPROVAL_029')
  check(override.includes('ACTORLOGY_GATE_A1_CLOUD_IDENTITY_DISCOVERY_OVERRIDE'), 'OVERRIDE_MARKER')
  check(handoff.includes('ACTORLOGY_GATE_A1_CLOUD_IDENTITY_DISCOVERY_HANDOFF'), 'HANDOFF_MARKER')
  return errors
}
