import { createHash } from 'node:crypto'
import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const baseline = '4b662594dc4aea97430d8afcf2eabba79bdee5a3'
export const branch = 'fix/gate-b-credential-remediation-evidence-v0.1'
export const artifactPath = 'artifacts/firebase-pilot-gate-b-acceptance/gate-b-pilot-base-environment-acceptance.v0.1.json'
export const docsDirectory = 'docs/actorlogy/firebase-pilot-gate-b-acceptance'
export const expectedDocs = [
  'GATE-B-ACCEPTANCE-AUDIT.md',
  'PROJECT_BILLING_AUDIT.md',
  'FIREBASE_APP_AUDIT.md',
  'FIRESTORE_AUDIT.md',
  'AUTHENTICATION_AUDIT.md',
  'FUNCTIONS_HOSTING_AUDIT.md',
  'APP_CHECK_IAM_BOUNDARY_AUDIT.md',
  'LOCAL_PILOT_ENVIRONMENT_AUDIT.md',
  'DEFAULT_TARGET_SAFETY_AUDIT.md',
  'FROZEN_ISOLATION_AUDIT.md',
  'ENTERPRISE_READINESS_EVIDENCE.md',
  'CREDENTIAL_REMEDIATION_EVIDENCE.md',
  'GATE-B-LIMITATIONS.md',
  'FINAL_ACCEPTANCE_EVIDENCE.md',
]

export const approvalPaths = Array.from({ length: 8 }, (_, index) => {
  const number = 31 + index
  const suffixes = [
    'Gate-A2-Pilot-Project-Creation',
    'Gate-B1-Add-Firebase-To-Pilot-Project',
    'Gate-B2-Pilot-Web-App-Registration',
    'Gate-B3-Pilot-Firestore-Creation',
    'Gate-B4-Identity-Platform-Acceptance',
    'Gate-B5-Pilot-Web-Environment-Configuration',
    'Gate-B-Pilot-Base-Environment-Acceptance-Audit',
    'Gate-B-Credential-Remediation-Acceptance-Correction',
  ]
  return `docs/actorlogy/HUMAN-APPROVAL-0${number}_v1.0.0_${suffixes[index]}.md`
})

export const scriptPaths = [
  'scripts/firebase-pilot-gate-b-audit-cloud-inventory.mjs',
  'scripts/firebase-pilot-gate-b-audit-lib.mjs',
  'scripts/firebase-pilot-gate-b-audit-report.mjs',
  'scripts/firebase-pilot-gate-b-audit-validate.mjs',
  'scripts/firebase-pilot-gate-b-audit-scope.mjs',
  'scripts/firebase-pilot-gate-b-audit-manifest.mjs',
]

export const relativePath = (...parts) => path.join(root, ...parts)
export const readJson = async relative => JSON.parse(await readFile(relativePath(...relative.split('/')), 'utf8'))
export const loadAudit = () => readJson(artifactPath)
export const sha256Bytes = bytes => createHash('sha256').update(bytes).digest('hex')
export const sha256File = async relative => sha256Bytes(await readFile(relativePath(...relative.split('/'))))
export const scalar = value => Array.isArray(value) ? value.join('; ') : value && typeof value === 'object' ? JSON.stringify(value) : String(value ?? '')
export const table = (rows, columns) => {
  const safe = value => scalar(value).replaceAll('|', '\\|').replaceAll('\n', ' ')
  return `| ${columns.join(' | ')} |\n| ${columns.map(() => '---').join(' | ')} |\n${rows.map(row => `| ${columns.map(column => safe(row[column])).join(' | ')} |`).join('\n')}\n`
}
export const bullets = values => values.map(value => `- ${scalar(value)}`).join('\n')
export const document = (audit, title, body) => `# ${title}\n\n` +
  `${audit.auditId} / ${audit.version} / ${audit.authority}\n\n` +
  `Status: **${audit.status}**\n\n` +
  `Audit date: ${audit.auditDate}\n\n` +
  `> AUDIT ONLY / READ ONLY CLOUD. No cloud, IAM, App Check, Runtime, Rules, dependency, or deployment mutation is authorized.\n\n${body.trim()}\n`

export async function git(args) {
  const { stdout } = await execFileAsync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 })
  return stdout.replaceAll('\r\n', '\n').trim()
}

export const registryPaths = () => [
  ...approvalPaths,
  artifactPath,
  ...expectedDocs.map(name => `${docsDirectory}/${name}`),
  ...scriptPaths,
]
