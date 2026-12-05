import { createHash } from 'node:crypto'
import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const parent = 'f7ff05090d3c0cc4763c61cb373234fc5d2b1b5c'
export const target = 'edcfbda9e253a815deb9bc143b2211452b74e497'
export const branch = 'audit/gate-c0-enterprise-provider-implementation-v0.1'
export const version = 'GATE-C0-AUDIT-0.1.0'
export const approvalPath = 'docs/actorlogy/HUMAN-APPROVAL-041_v1.0.0_Gate-C0-Enterprise-Provider-Independent-Implementation-Audit.md'
export const docsDirectory = 'docs/actorlogy/firebase-pilot-gate-c0-implementation-audit'
export const artifactPath = 'artifacts/firebase-pilot-gate-c0-implementation-audit/gate-c0-enterprise-provider-independent-audit.v0.1.json'
export const expectedDocs = [
  'INDEPENDENT_IMPLEMENTATION_AUDIT.md',
  'COMMITTED_SCOPE_AUDIT.md',
  'PROVIDER_MATRIX_INDEPENDENT_EVIDENCE.md',
  'DEBUG_TOKEN_AUDIT.md',
  'TOKEN_INVARIANT_AUDIT.md',
  'API_CLIENT_REPLAY_AUDIT.md',
  'SECURITY_BOUNDARY_AUDIT.md',
  'BUILD_REGRESSION_AUDIT.md',
  'PROTECTED_DIFF_AUDIT.md',
  'AUDIT_LIMITATIONS.md',
  'FINAL_AUDIT_EVIDENCE.md',
]
export const scriptPaths = [
  'scripts/firebase-pilot-gate-c0-audit-lib.mjs',
  'scripts/firebase-pilot-gate-c0-audit-scope.mjs',
  'scripts/firebase-pilot-gate-c0-audit-validate.mjs',
  'scripts/firebase-pilot-gate-c0-audit-manifest.mjs',
]
export const auditPaths = [
  approvalPath,
  artifactPath,
  ...expectedDocs.map(name => `${docsDirectory}/${name}`),
  ...scriptPaths,
]

export const relativePath = (...parts) => path.join(root, ...parts)
export const readJson = async relative => JSON.parse(await readFile(relativePath(...relative.split('/')), 'utf8'))
export const sha256Bytes = bytes => createHash('sha256').update(bytes).digest('hex')
export const sha256File = async relative => sha256Bytes(await readFile(relativePath(...relative.split('/'))))

export async function git(args) {
  const { stdout } = await execFileAsync('git', args, {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  })
  return stdout.replaceAll('\r\n', '\n').trim()
}

export async function gitFile(revision, file) {
  return git(['show', `${revision}:${file}`])
}

export function lines(value) {
  return value.split('\n').map(line => line.trim()).filter(Boolean)
}

export function assert(condition, code) {
  if (!condition) throw new Error(code)
}

export function isAllowedAuditPath(file) {
  return file === 'AGENTS.override.md' ||
    file === 'docs/actorlogy/CODEX_HANDOFF.md' ||
    file === 'docs/actorlogy/spec-manifest.json' ||
    auditPaths.includes(file)
}
