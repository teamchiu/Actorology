import { createHash } from 'node:crypto'
import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
const exec = promisify(execFile)
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const parent = 'c31a32dc58b83561c5e7e21d217a92b0f6ff0fc2'
export const branch = 'audit/gate-c1a-external-state-discovery-v0.1'
export const approval = 'docs/actorlogy/HUMAN-APPROVAL-043_v1.0.0_Gate-C1A-External-State-Discovery.md'
export const docsDir = 'docs/actorlogy/firebase-pilot-gate-c1a-discovery'
export const artifact = 'artifacts/firebase-pilot-gate-c1a-discovery/gate-c1a-external-state-discovery.v0.1.json'
export const docs = ['PRE_STATE.md','PERMISSION_EVIDENCE.md','TEMPORARY_API_ENABLEMENT_EVIDENCE.md','RECAPTCHA_KEY_INVENTORY.md','APP_CHECK_ENTERPRISE_CONFIG_INVENTORY.md','APP_CHECK_ENFORCEMENT_INVENTORY.md','SERVICE_IDENTITY_SIDE_EFFECT_AUDIT.md','ROLLBACK_CAPABILITY_FINDING.md','API_RESTORE_EVIDENCE.md','POST_STATE.md','C1A_LIMITATIONS.md','FINAL_DISCOVERY_EVIDENCE.md']
export const scripts = ['scripts/firebase-pilot-gate-c1a-discovery-run.mjs','scripts/firebase-pilot-gate-c1a-discovery-lib.mjs','scripts/firebase-pilot-gate-c1a-discovery-validate.mjs','scripts/firebase-pilot-gate-c1a-discovery-manifest.mjs']
export const paths = [approval, artifact, ...docs.map(x=>`${docsDir}/${x}`), ...scripts]
export const sha = value => createHash('sha256').update(value).digest('hex')
export const fileSha = async p => sha(await readFile(path.join(root, p)))
export const readJson = async p => JSON.parse(await readFile(path.join(root, p), 'utf8'))
export const git = async args => (await exec('git', args, { cwd: root, encoding:'utf8', maxBuffer:20e6 })).stdout.replaceAll('\r\n','\n').trim()
export const assert = (ok, code) => { if (!ok) throw new Error(code) }
export const allowed = p => paths.includes(p) || ['AGENTS.override.md','docs/actorlogy/CODEX_HANDOFF.md','docs/actorlogy/spec-manifest.json'].includes(p)
