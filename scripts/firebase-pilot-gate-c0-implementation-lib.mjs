import { createHash } from 'node:crypto'
import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const parent = 'f7ff05090d3c0cc4763c61cb373234fc5d2b1b5c'
export const branch = 'impl/gate-c0-enterprise-provider-v0.1'
export const approvalPath = 'docs/actorlogy/HUMAN-APPROVAL-040_v1.0.0_Gate-C0-App-Check-Enterprise-Provider-Implementation.md'
export const artifactPath = 'artifacts/firebase-pilot-gate-c0-implementation/gate-c0-enterprise-provider-implementation.v0.1.json'
export const docsDirectory = 'docs/actorlogy/firebase-pilot-gate-c0-implementation'
export const runtimePath = 'src/firebase/config.ts'
export const testPaths = [
  'src/__tests__/gateC0AppCheckProvider.test.ts',
  'src/__tests__/gateC0ApiClient.test.ts',
]
export const expectedDocs = [
  'IMPLEMENTATION_SUMMARY.md',
  'PROVIDER_IMPLEMENTATION_EVIDENCE.md',
  'PROVIDER_MATRIX_TEST_EVIDENCE.md',
  'DEBUG_TOKEN_INVARIANT_EVIDENCE.md',
  'REPLAY_PROTECTION_REGRESSION.md',
  'BUILD_REGRESSION_EVIDENCE.md',
  'SECURITY_BOUNDARY_RECHECK.md',
  'IMPLEMENTATION_LIMITATIONS.md',
  'FINAL_IMPLEMENTATION_EVIDENCE.md',
]
export const scriptPaths = [
  'scripts/firebase-pilot-gate-c0-implementation-lib.mjs',
  'scripts/firebase-pilot-gate-c0-implementation-report.mjs',
  'scripts/firebase-pilot-gate-c0-implementation-validate.mjs',
  'scripts/firebase-pilot-gate-c0-implementation-scope.mjs',
  'scripts/firebase-pilot-gate-c0-implementation-manifest.mjs',
]
export const relativePath = (...parts) => path.join(root, ...parts)
export const readJson = async relative => JSON.parse(await readFile(relativePath(...relative.split('/')), 'utf8'))
export const loadImplementation = () => readJson(artifactPath)
export const sha256Bytes = bytes => createHash('sha256').update(bytes).digest('hex')
export const sha256File = async relative => sha256Bytes(await readFile(relativePath(...relative.split('/'))))
export const scalar = value => Array.isArray(value) ? value.join('; ') : value && typeof value === 'object' ? JSON.stringify(value) : String(value ?? '')
export const table = (rows, columns) => {
  const safe = value => scalar(value).replaceAll('|', '\\|').replaceAll('\n', ' ')
  return `| ${columns.join(' | ')} |\n| ${columns.map(() => '---').join(' | ')} |\n${rows.map(row => `| ${columns.map(column => safe(row[column])).join(' | ')} |`).join('\n')}\n`
}
export const bullets = values => values.map(value => `- ${scalar(value)}`).join('\n')
export const document = (implementation, title, body) => `# ${title}\n\n${implementation.implementationId} / ${implementation.version} / ${implementation.authority}\n\nStatus: **${implementation.status}**\n\nImplementation date: ${implementation.implementationDate}\n\n> LOCAL IMPLEMENTATION ONLY. Cloud App Check configuration, Enterprise key creation, IAM, Hosted E2E, deployment, Production Write and Production Pilot remain unauthorized.\n\n${body.trim()}\n`

export async function git(args) {
  const { stdout } = await execFileAsync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 })
  return stdout.replaceAll('\r\n', '\n').trim()
}

export async function candidateChangedPaths() {
  const head = await git(['rev-parse', 'HEAD'])
  const args = head === parent ? ['diff', '--cached', '--name-only'] : ['diff', '--name-only', `${parent}..${head}`]
  return (await git(args)).split('\n').filter(Boolean)
}

export const newRegistryPaths = () => [
  approvalPath,
  artifactPath,
  runtimePath,
  ...testPaths,
  ...expectedDocs.map(name => `${docsDirectory}/${name}`),
  ...scriptPaths,
]
