import { createHash } from 'node:crypto'
import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const parent = 'f27817a14bb21ffde4dd726ee3e2fc482bceb52f'
export const branch = 'review/gate-c0-app-check-enterprise-provider-v0.1'
export const approvalPath = 'docs/actorlogy/HUMAN-APPROVAL-039_v1.0.0_Gate-C0-App-Check-Enterprise-Provider-Correction-Review.md'
export const artifactPath = 'artifacts/firebase-pilot-gate-c0-review/gate-c0-enterprise-provider-review.v0.1.json'
export const docsDirectory = 'docs/actorlogy/firebase-pilot-gate-c0-review'
export const expectedDocs = [
  'CURRENT_PROVIDER_INVENTORY.md',
  'ENTERPRISE_PROVIDER_TARGET_DESIGN.md',
  'PROVIDER_SELECTION_MATRIX.md',
  'APP_CHECK_SECURITY_BOUNDARY.md',
  'ENVIRONMENT_CONTRACT.md',
  'TEST_ACCEPTANCE_PLAN.md',
  'C1_EXTERNAL_CHANGE_PREREQUISITES.md',
  'C0_LIMITATIONS.md',
  'FINAL_REVIEW_EVIDENCE.md',
]
export const scriptPaths = [
  'scripts/firebase-pilot-gate-c0-review-lib.mjs',
  'scripts/firebase-pilot-gate-c0-review-report.mjs',
  'scripts/firebase-pilot-gate-c0-review-validate.mjs',
  'scripts/firebase-pilot-gate-c0-review-scope.mjs',
  'scripts/firebase-pilot-gate-c0-review-manifest.mjs',
]
export const relativePath = (...parts) => path.join(root, ...parts)
export const readJson = async relative => JSON.parse(await readFile(relativePath(...relative.split('/')), 'utf8'))
export const loadReview = () => readJson(artifactPath)
export const sha256Bytes = bytes => createHash('sha256').update(bytes).digest('hex')
export const sha256File = async relative => sha256Bytes(await readFile(relativePath(...relative.split('/'))))
export const scalar = value => Array.isArray(value) ? value.join('; ') : value && typeof value === 'object' ? JSON.stringify(value) : String(value ?? '')
export const table = (rows, columns) => {
  const safe = value => scalar(value).replaceAll('|', '\\|').replaceAll('\n', ' ')
  return `| ${columns.join(' | ')} |\n| ${columns.map(() => '---').join(' | ')} |\n${rows.map(row => `| ${columns.map(column => safe(row[column])).join(' | ')} |`).join('\n')}\n`
}
export const bullets = values => values.map(value => `- ${scalar(value)}`).join('\n')
export const document = (review, title, body) => `# ${title}\n\n${review.reviewId} / ${review.version} / ${review.authority}\n\nStatus: **${review.status}**\n\nReview date: ${review.reviewDate}\n\n> REVIEW ONLY. Runtime, tests, environment files, cloud resources, App Check registration/enforcement, IAM, deployment, and Pilot activation remain unauthorized.\n\n${body.trim()}\n`

export async function git(args) {
  const { stdout } = await execFileAsync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 })
  return stdout.replaceAll('\r\n', '\n').trim()
}

export const registryPaths = () => [
  approvalPath,
  artifactPath,
  ...expectedDocs.map(name => `${docsDirectory}/${name}`),
  ...scriptPaths,
]
