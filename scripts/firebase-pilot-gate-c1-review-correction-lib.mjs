import { createHash } from 'node:crypto'
import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
const exec=promisify(execFile)
export const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')
export const original='c31a32dc58b83561c5e7e21d217a92b0f6ff0fc2'
export const parent='e0de19d139287717555255e7f7765750f667fc4a'
export const branch='fix/gate-c1-review-correction-v0.1'
export const approval='docs/actorlogy/HUMAN-APPROVAL-044_v1.0.0_Gate-C1-Review-Correction-After-External-Discovery.md'
export const c1aArtifact='artifacts/firebase-pilot-gate-c1a-discovery/gate-c1a-external-state-discovery.v0.1.json'
export const c1DocsDir='docs/actorlogy/firebase-pilot-gate-c1-review'
export const c1Docs=['CURRENT_EXTERNAL_STATE_INVENTORY.md','RECAPTCHA_ENTERPRISE_KEY_SPEC.md','HOSTED_DOMAIN_DECISION.md','APP_CHECK_REGISTRATION_SPEC.md','TTL_THRESHOLD_DECISION.md','API_ENABLEMENT_PLAN.md','PERMISSION_IAM_REVIEW.md','EXACT_CHANGE_SEQUENCE.md','ROLLBACK_PLAN.md','SECURITY_BOUNDARY_REVIEW.md','EXTERNAL_CHANGE_ACCEPTANCE_PLAN.md','C1_LIMITATIONS.md','FINAL_REVIEW_EVIDENCE.md'].map(x=>`${c1DocsDir}/${x}`)
export const correctionDir='docs/actorlogy/firebase-pilot-gate-c1-review-correction'
export const correctionDocs=['C1A_FINDINGS_INTEGRATION.md','ROLLBACK_MODEL_CORRECTION.md','TWO_PHASE_EXTERNAL_CHANGE_PLAN.md','C1B_KEY_PREPARATION_PLAN.md','C1C_ONE_WAY_REGISTRATION_BOUNDARY.md','SERVICE_ACCOUNT_RESIDUAL_LIMITATION.md','CORRECTED_SECURITY_BOUNDARY.md','CORRECTED_FINAL_REVIEW_EVIDENCE.md'].map(x=>`${correctionDir}/${x}`)
export const artifact='artifacts/firebase-pilot-gate-c1-review-correction/gate-c1-review-correction.v0.1.json'
export const scripts=['scripts/firebase-pilot-gate-c1-review-correction-lib.mjs','scripts/firebase-pilot-gate-c1-review-correction-validate.mjs','scripts/firebase-pilot-gate-c1-review-correction-manifest.mjs']
export const newPaths=[approval,artifact,...correctionDocs,...scripts]
export const allowed=p=>newPaths.includes(p)||c1Docs.includes(p)||['AGENTS.override.md','docs/actorlogy/CODEX_HANDOFF.md','docs/actorlogy/spec-manifest.json'].includes(p)
export const sha=x=>createHash('sha256').update(x).digest('hex')
export const fileSha=async p=>sha(await readFile(path.join(root,p)))
export const readJson=async p=>JSON.parse(await readFile(path.join(root,p),'utf8'))
export const git=async a=>(await exec('git',a,{cwd:root,encoding:'utf8',maxBuffer:20e6})).stdout.replaceAll('\r\n','\n').trim()
export const assert=(v,c)=>{if(!v)throw new Error(c)}
