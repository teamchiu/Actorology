import { readFile } from 'node:fs/promises'
import {
  approvalPath, artifactPath, assert, git, parent, readJson, relativePath,
  reviewPaths, sha256File,
} from './firebase-pilot-gate-c1-review-lib.mjs'

const checks = []
const check = (condition, code) => { assert(condition, code); checks.push(code) }
const artifact = await readJson(artifactPath)

check(artifact.status === 'BLOCKED', 'TRUTHFUL_BLOCKED_DISPOSITION')
check(artifact.blockers.length === 3 && artifact.blockers.every(item => item.status === 'OPEN' && item.resolution), 'OPEN_BLOCKERS_DOCUMENTED')
check(artifact.externalChangeEligible === false, 'NO_PREMATURE_ELIGIBILITY')
check(artifact.regressions.executedOn === '2026-09-04' && Object.values(artifact.regressions.exitCodes).every(value => value === 0), 'DATED_REGRESSION_EVIDENCE')
check(artifact.parentFrozenCommit === parent, 'FROZEN_PARENT')
check(artifact.target.projectId === 'actorlogy-pilot-kr-01', 'PROJECT_ID_EXACT')
check(artifact.target.projectNumber === '157749312265', 'PROJECT_NUMBER_EXACT')
check(artifact.target.appId === '1:157749312265:web:4a1035e9f5fb5dda9c31d8', 'APP_ID_EXACT')
check(artifact.currentExternalState.recaptchaEnterpriseApi === 'DISABLED', 'RECAPTCHA_API_DISABLED')
check(artifact.currentExternalState.firebaseAppCheckApi === 'DISABLED', 'APP_CHECK_API_DISABLED')
check(artifact.currentExternalState.recaptchaKeys === 'UNVERIFIED_API_DISABLED', 'KEY_STATE_NOT_INFERRED')
check(artifact.currentExternalState.appCheckServiceEnforcement === 'UNVERIFIED_API_DISABLED', 'ENFORCEMENT_STATE_NOT_INFERRED')
check(artifact.currentExternalState.requiredPermissionPreflight === 'ALL_9_GRANTED', 'PERMISSION_PREFLIGHT')

const docs = artifact.officialDocumentation
for (const [key, value] of Object.entries(docs)) {
  if (key !== 'checkedOn' && key !== 'ttlRange' && key !== 'defaultTtl' && key !== 'defaultRiskThreshold') check(value === true, `OFFICIAL_DOC:${key}`)
}
check(docs.ttlRange === '1800s..604800s' && docs.defaultTtl === '3600s', 'TTL_OFFICIAL_VALUES')
check(docs.defaultRiskThreshold === 0.5, 'THRESHOLD_OFFICIAL_VALUE')

const key = artifact.keySpecification
check(key.platform === 'WEB' && key.integrationType === 'SCORE' && key.challenge === 'OFF', 'KEY_TYPE_EXACT')
check(key.allowAllDomains === false && key.domainVerification === 'ON' && key.localhostPresent === false, 'DOMAIN_SECURITY')
check(JSON.stringify(key.allowedDomains) === JSON.stringify(['actorlogy-pilot-kr-01.web.app', 'actorlogy-pilot-kr-01.firebaseapp.com']), 'DOMAIN_SET_EXACT')
check(key.siteKey === 'FUTURE_CREATE_RESULT_NOT_GUESSED', 'SITE_KEY_NOT_GUESSED')

const registration = artifact.appCheckRegistration
check(registration.resource === 'projects/157749312265/apps/1:157749312265:web:4a1035e9f5fb5dda9c31d8/recaptchaEnterpriseConfig', 'REGISTRATION_RESOURCE_EXACT')
check(registration.tokenTtl === '3600s' && registration.minValidScore === 0.5, 'REGISTRATION_DEFAULTS')
check(registration.enforcement === 'OFF', 'ENFORCEMENT_OFF')
check(artifact.cloudMutationCount === 0, 'CLOUD_MUTATION_ZERO')
check(Object.values(artifact.authorities).every(value => value === false), 'ALL_AUTHORITIES_FALSE')

const sequence = await readFile(relativePath('docs', 'actorlogy', 'firebase-pilot-gate-c1-review', 'EXACT_CHANGE_SEQUENCE.md'), 'utf8')
check(sequence.includes('--project=actorlogy-pilot-kr-01') && sequence.includes('--project actorlogy-pilot-kr-01'), 'EXACT_PROJECT_FLAGS')
check(sequence.includes('LIST_KEYS_AND_STOP') === false && sequence.includes('Any existing/conflicting key means STOP'), 'FAIL_CLOSED_KEY_DISCOVERY')
check(sequence.includes('Do not patch a service resource'), 'NO_ENFORCEMENT_PATCH')
check(sequence.includes('FUTURE_VERIFIED_SITE_KEY_FROM_STEP_3'), 'FUTURE_SITE_KEY_PLACEHOLDER')
check(!sequence.includes('gcloud services describe') && sequence.includes('https://serviceusage.googleapis.com/v1/projects/157749312265/services/'), 'DOCUMENTED_SERVICE_READBACK')

const approval = await readFile(relativePath(...approvalPath.split('/')), 'utf8')
check(/Status: ACTIVE/.test(approval) && approval.includes(parent), 'APPROVAL_042_ACTIVE')

const manifest = await readJson('docs/actorlogy/spec-manifest.json')
const ids = manifest.document_registry.map(item => item.document_id)
const paths = manifest.document_registry.map(item => item.path)
check(new Set(ids).size === ids.length, 'MANIFEST_DUPLICATE_ID_ZERO')
check(new Set(paths).size === paths.length, 'MANIFEST_DUPLICATE_PATH_ZERO')
for (const entry of manifest.document_registry) check(await sha256File(entry.path) === entry.sha256, `MANIFEST_HASH:${entry.document_id}`)
const entries = manifest.document_registry.filter(item => item.document_id === 'HUMAN-APPROVAL-042' || item.document_id.startsWith('GATE-C1-REVIEW-'))
check(entries.length === reviewPaths.length, 'REVIEW_MANIFEST_ENTRY_COUNT')
check(entries.every(item => item.implementation_authority === false && item.real_data_authorized === false && item.external_change_authority === false), 'REVIEW_AUTHORITIES_FALSE')
const parentManifest = JSON.parse(await git(['show', `${parent}:docs/actorlogy/spec-manifest.json`]))
check(JSON.stringify(manifest.implementation_allowlist) === JSON.stringify(parentManifest.implementation_allowlist), 'IMPLEMENTATION_ALLOWLIST_UNCHANGED')
for (const entry of parentManifest.document_registry) {
  const current = manifest.document_registry.find(item => item.document_id === entry.document_id)
  const expected = { ...entry }
  if (['AGENTS.override.md', 'docs/actorlogy/CODEX_HANDOFF.md'].includes(entry.path)) expected.sha256 = current?.sha256
  check(JSON.stringify(current) === JSON.stringify(expected), `EXISTING_REGISTRY_UNCHANGED:${entry.document_id}`)
}

console.log(`Gate C1 package integrity PASS (${checks.length} checks including ${manifest.document_registry.length} manifest hashes)`)
console.log('GATE C1 EXTERNAL APP CHECK CHANGE REVIEW BLOCKED')
console.log('EXTERNAL CHANGE PLAN NOT FROZEN; EXTERNAL CHANGE ELIGIBILITY BLOCKED')
