import { createHash } from 'node:crypto'
import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const parent = 'f8c871e384e5073652c2d350042667bb562c6828'
export const branch = 'review/gate-c1-external-app-check-change-v0.1'
export const version = 'GATE-C1-REVIEW-0.1.0'
export const approvalPath = 'docs/actorlogy/HUMAN-APPROVAL-042_v1.0.0_Gate-C1-External-App-Check-Change-Review.md'
export const docsDirectory = 'docs/actorlogy/firebase-pilot-gate-c1-review'
export const artifactPath = 'artifacts/firebase-pilot-gate-c1-review/gate-c1-external-app-check-change-review.v0.1.json'
export const expectedDocs = [
  'CURRENT_EXTERNAL_STATE_INVENTORY.md', 'RECAPTCHA_ENTERPRISE_KEY_SPEC.md',
  'HOSTED_DOMAIN_DECISION.md', 'APP_CHECK_REGISTRATION_SPEC.md',
  'TTL_THRESHOLD_DECISION.md', 'API_ENABLEMENT_PLAN.md',
  'PERMISSION_IAM_REVIEW.md', 'EXACT_CHANGE_SEQUENCE.md', 'ROLLBACK_PLAN.md',
  'SECURITY_BOUNDARY_REVIEW.md', 'EXTERNAL_CHANGE_ACCEPTANCE_PLAN.md',
  'C1_LIMITATIONS.md', 'FINAL_REVIEW_EVIDENCE.md',
]
export const scriptPaths = [
  'scripts/firebase-pilot-gate-c1-review-cloud-inventory.mjs',
  'scripts/firebase-pilot-gate-c1-review-lib.mjs',
  'scripts/firebase-pilot-gate-c1-review-scope.mjs',
  'scripts/firebase-pilot-gate-c1-review-validate.mjs',
  'scripts/firebase-pilot-gate-c1-review-manifest.mjs',
]
export const reviewPaths = [approvalPath, artifactPath, ...expectedDocs.map(name => `${docsDirectory}/${name}`), ...scriptPaths]
export const relativePath = (...parts) => path.join(root, ...parts)
export const readJson = async file => JSON.parse(await readFile(relativePath(...file.split('/')), 'utf8'))
export const sha256Bytes = bytes => createHash('sha256').update(bytes).digest('hex')
export const sha256File = async file => sha256Bytes(await readFile(relativePath(...file.split('/'))))
export const lines = value => value.split('\n').map(item => item.trim()).filter(Boolean)
export function assert(condition, code) { if (!condition) throw new Error(code) }
export async function git(args) {
  const { stdout } = await execFileAsync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 })
  return stdout.replaceAll('\r\n', '\n').trim()
}
export function isAllowedReviewPath(file) {
  return file === 'AGENTS.override.md' || file === 'docs/actorlogy/CODEX_HANDOFF.md' ||
  file === 'docs/actorlogy/spec-manifest.json' || reviewPaths.includes(file)
}
