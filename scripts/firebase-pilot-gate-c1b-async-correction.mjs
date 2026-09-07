import {createHash} from 'node:crypto'
import {execFile} from 'node:child_process'
import {createRequire} from 'node:module'
import {mkdir, readFile, writeFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {promisify} from 'node:util'

const exec = promisify(execFile)
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const project = 'actorlogy-pilot-kr-01'
const number = '157749312265'
const app = '1:157749312265:web:4a1035e9f5fb5dda9c31d8'
const parent = '3831c20ca4e78c6ce72bc6badc774edbb264719f'
const frozenDesign = '6665605e1c3f33f2ffd64009b786ba05373ec4c5'
const branch = 'fix/gate-c1b-async-operation-retry-v0.1'
const approval = 'docs/actorlogy/HUMAN-APPROVAL-046_v1.0.0_Gate-C1B-Async-Operation-Correction-Retry.md'
const output = path.join(root, 'artifacts/firebase-pilot-gate-c1b-async-correction/gate-c1b-async-operation-correction.v0.1.json')
const priorOutput = path.join(root, 'artifacts/firebase-pilot-gate-c1b-key-preparation/gate-c1b-enterprise-key-preparation.v0.1.json')
const c1aOutput = path.join(root, 'artifacts/firebase-pilot-gate-c1a-discovery/gate-c1a-external-state-discovery.v0.1.json')
const apis = ['recaptchaenterprise.googleapis.com', 'firebaseappcheck.googleapis.com']
const domains = ['actorlogy-pilot-kr-01.web.app', 'actorlogy-pilot-kr-01.firebaseapp.com']
const displayName = 'Actorlogy Pilot Web App Check'
const configPath = `/projects/${number}/apps/${app}/recaptchaEnterpriseConfig`
const gcloud = path.join(process.env.LOCALAPPDATA ?? '', 'Google', 'Cloud SDK', 'google-cloud-sdk', 'bin', 'gcloud.ps1')
const envFiles = ['.env', '.env.pilot', '.env.example', '.env.development', '.env.production']
const origins = {su: 'https://serviceusage.googleapis.com', rm: 'https://cloudresourcemanager.googleapis.com', fb: 'https://firebase.googleapis.com', rc: 'https://recaptchaenterprise.googleapis.com', ac: 'https://firebaseappcheck.googleapis.com'}
const canonical = value => JSON.stringify(value, (_, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v)
const hash = value => createHash('sha256').update(typeof value === 'string' ? value : canonical(value)).digest('hex')
const assert = (condition, code) => { if (!condition) throw new Error(code) }
const safeError = error => ({status: Number.isInteger(error?.status) ? error.status : null, code: typeof error?.code === 'string' ? error.code : null, reason: /^[A-Z][A-Z0-9_]+$/.test(error?.message ?? '') ? error.message : 'ERROR_DETAILS_REDACTED'})
const now = () => new Date().toISOString()
const sortObjects = values => values.sort((a, b) => canonical(a).localeCompare(canonical(b)))

const require = createRequire(import.meta.url)
const auth = require('firebase-tools/lib/auth')
const {Client} = require('firebase-tools/lib/apiv2')

async function load(file = output) { return JSON.parse(await readFile(file, 'utf8')) }
async function save(result) { await mkdir(path.dirname(output), {recursive: true}); await writeFile(output, `${JSON.stringify(result, null, 2)}\n`) }
async function fileHashes() { return Object.fromEntries(await Promise.all(envFiles.map(async file => [file, hash(await readFile(path.join(root, file), 'utf8'))]))) }
function findOperationNames(value, found = []) {
  if (typeof value === 'string' && /^operations\/[A-Za-z0-9._-]+$/.test(value)) found.push(value)
  else if (Array.isArray(value)) value.forEach(item => findOperationNames(item, found))
  else if (value && typeof value === 'object') Object.values(value).forEach(item => findOperationNames(item, found))
  return [...new Set(found)]
}
function keySummary(key) {
  return {resourceHash: hash(key.name ?? ''), resourceSuffix: (key.name ?? '').slice(-6), displayName: key.displayName ?? null,
    platform: key.webSettings ? 'WEB' : 'OTHER', integrationType: key.webSettings?.integrationType ?? null,
    allowedDomains: [...(key.webSettings?.allowedDomains ?? [])].sort(), allowAllDomains: key.webSettings?.allowAllDomains === true,
    allowAmpTraffic: key.webSettings?.allowAmpTraffic === true, challengeSecurityPreference: key.webSettings?.challengeSecurityPreference ?? null,
    challengeSettingsPresent: Boolean(key.webSettings?.challengeSettings), testingOptionsPresent: Boolean(key.testingOptions),
    wafSettingsPresent: Boolean(key.wafSettings), rawHash: hash(key)}
}
function exactKey(summary) {
  return summary.displayName === displayName && summary.platform === 'WEB' && summary.integrationType === 'SCORE' &&
    summary.allowAllDomains === false && summary.allowAmpTraffic === false && summary.challengeSecurityPreference === null &&
    summary.challengeSettingsPresent === false && summary.testingOptionsPresent === false && summary.wafSettingsPresent === false &&
    canonical(summary.allowedDomains) === canonical([...domains].sort()) && !summary.allowedDomains.includes('localhost')
}
function parseArgs() {
  const args = process.argv.slice(2)
  const pi = args.indexOf('--project')
  assert(pi >= 0 && args[pi + 1] === project, 'EXACT_PROJECT_ARGUMENT_REQUIRED')
  const modes = ['--preflight', '--submit-enable', '--poll', '--read-state', '--pre-key-check', '--create-key', '--reconcile-key', '--finalize', '--submit-disable', '--finalize-blocked', '--self-test']
  const mode = modes.find(item => args.includes(item)); assert(mode, 'MODE_REQUIRED')
  const at = name => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined }
  const serviceModes = new Set(['--submit-enable', '--poll', '--read-state', '--submit-disable'])
  return {mode, service: serviceModes.has(mode) ? at(mode) : undefined, expected: mode === '--read-state' ? args[args.indexOf(mode) + 2] : undefined, action: mode === '--poll' ? args[args.indexOf(mode) + 2] : undefined}
}

if (process.argv.includes('--self-test')) {
  let checks = 0
  assert(apis.length === 2 && apis[0].startsWith('recaptcha'), 'API_ORDER'); checks++
  assert(new Set(domains).size === 2 && !domains.includes('localhost'), 'DOMAINS'); checks++
  assert(exactKey({displayName, platform: 'WEB', integrationType: 'SCORE', allowedDomains: [...domains].sort(), allowAllDomains: false, allowAmpTraffic: false, challengeSecurityPreference: null, challengeSettingsPresent: false, testingOptionsPresent: false, wafSettingsPresent: false}), 'EXACT_KEY'); checks++
  assert(!exactKey({displayName, platform: 'WEB', integrationType: 'SCORE', allowedDomains: ['localhost'], allowAllDomains: false}), 'BAD_KEY'); checks++
  assert(findOperationNames({name: 'operations/abc_123'}).length === 1, 'OP_CAPTURE'); checks++
  assert(findOperationNames({name: 'projects/x'}).length === 0, 'OP_REJECT'); checks++
  console.log(`C1B async correction safety self-test PASS (${checks} checks; no network)`)
  process.exit(0)
}

const {mode, service, expected, action} = parseArgs()
assert((await exec('git', ['branch', '--show-current'], {cwd: root, encoding: 'utf8'})).stdout.trim() === branch, 'BRANCH_MISMATCH')
assert((await readFile(path.join(root, approval), 'utf8')).includes('Status: ACTIVE'), 'APPROVAL_NOT_ACTIVE')
const account = auth.getProjectDefaultAccount(root); assert(account, 'NO_EXISTING_ACCOUNT'); auth.setActiveAccount({}, account)
const clients = Object.fromEntries(Object.entries(origins).map(([name, urlPrefix]) => [name, new Client({urlPrefix, apiVersion: name === 'fb' ? 'v1beta1' : 'v1', auth: true})]))
const headers = {'x-goog-user-project': project}
async function get(client, resource, queryParams = {}) { return (await clients[client].get(resource, {headers, queryParams, timeout: 30000})).body }
async function post(client, resource, body) { return (await clients[client].post(resource, body, {headers, timeout: 30000})).body }
async function pages(client, resource, field) { const all = []; let pageToken; do { const body = await get(client, resource, {pageSize: '100', ...(pageToken ? {pageToken} : {})}); all.push(...(body[field] ?? [])); pageToken = body.nextPageToken } while (pageToken); return all }
async function state(api) { return (await get('su', `/projects/${number}/services/${api}`)).state }
async function iamSnapshot() {
  const policy = await post('rm', `/projects/${project}:getIamPolicy`, {options: {requestedPolicyVersion: 3}})
  const bindings = sortObjects((policy.bindings ?? []).map(binding => ({role: binding.role, conditionHash: binding.condition ? hash(binding.condition) : null, members: (binding.members ?? []).map(hash).sort()})))
  const managed = (policy.bindings ?? []).flatMap(binding => binding.members ?? []).filter(member => /^serviceAccount:(?:service-157749312265@gcp-sa-[a-z0-9-]+\.iam\.gserviceaccount\.com|157749312265@cloudservices\.gserviceaccount\.com)$/.test(member)).map(hash).sort()
  return {policyHash: hash(bindings), boundGoogleManagedIdentitySetHash: hash(managed), boundGoogleManagedIdentityCount: managed.length,
    currentAccountOwner: (policy.bindings ?? []).some(binding => binding.role === 'roles/owner' && !binding.condition && binding.members?.includes(`user:${account.user.email}`))}
}
async function keys() { return pages('rc', `/projects/${project}/keys`, 'keys') }
async function config() { const item = await get('ac', configPath); return {classification: item.siteKey ? 'CONFIGURED' : 'UNCONFIGURED/EMPTY', siteKeyPresent: Boolean(item.siteKey), siteKeyHash: item.siteKey ? hash(item.siteKey) : null, tokenTtl: item.tokenTtl ?? null, minValidScore: item.riskAnalysis?.minValidScore ?? null, rawHash: hash(item)} }
async function enforcement() { const items = await pages('ac', `/projects/${number}/services`, 'services'); return {count: items.length, records: sortObjects(items.map(item => ({resourceHash: hash(item.name), enforcementMode: item.enforcementMode ?? null, rawHash: hash(item)})))} }
const entry = (result, kind, details = {}) => { const item = {kind, at: now(), ...details}; result.ledger.push(item); return item }

let result
try {
  if (mode === '--preflight') {
    assert((await exec('git', ['rev-parse', 'HEAD'], {cwd: root, encoding: 'utf8'})).stdout.trim() === parent, 'PARENT_MISMATCH')
    const prior = await load(priorOutput); const c1a = await load(c1aOutput)
    const priorOperations = findOperationNames(prior); assert(priorOperations.length === 0, 'UNEXPECTED_PRIOR_OPERATION_NAME')
    const apiState = Object.fromEntries(await Promise.all(apis.map(async api => [api, await state(api)])))
    assert(apis.every(api => apiState[api] === 'DISABLED'), 'PRE_API_STATE_MISMATCH')
    const projectInfo = await get('rm', `/projects/${project}`); assert(projectInfo.projectId === project && String(projectInfo.projectNumber) === number && projectInfo.lifecycleState === 'ACTIVE', 'PROJECT_IDENTITY_MISMATCH')
    const apps = await pages('fb', `/projects/${project}/webApps`, 'apps'); assert(apps.some(item => item.appId === app && item.state === 'ACTIVE'), 'APP_IDENTITY_MISMATCH')
    const iam = await iamSnapshot(); assert(iam.currentAccountOwner, 'CURRENT_ACCOUNT_NOT_OWNER')
    const frozen = c1a.finalEnabledDiscovery; assert(frozen.keys.count === 0 && frozen.config.siteKeyPresent === false && frozen.config.tokenTtl === '3600s' && frozen.config.minValidScore === 0.5 && frozen.enforcement.services.length === 0, 'C1A_FROZEN_HIDDEN_STATE_MISMATCH')
    assert(prior.cloudMutations.keyCreate === 0 && prior.recovery.keyCreationReached === false && apis.every(api => prior.recovery.apiState[api] === 'DISABLED'), 'FAILED_ATTEMPT_NOT_CLEANLY_RESTORED')
    result = {gate: 'C1B_ASYNC_CORRECTION', authority: 'HUMAN-APPROVAL-046', failedParent: parent, frozenDesign, branch,
      target: {projectId: project, projectNumber: number, appId: app}, status: 'READY_FOR_RECAPTCHA_ENABLE', startedAt: now(),
      priorOperationId: 'NOT_CAPTURED', priorOperationEvidenceHash: hash(prior), preApiState: apiState,
      preHiddenState: {evidenceBasis: 'C1A_FROZEN_DISCOVERY_PLUS_HAP045_NO_KEY_CREATE_AND_RESTORED_APIS', keyCount: 0, siteKeyPresent: false, tokenTtl: '3600s', minValidScore: 0.5, enforcementCount: 0},
      preIam: iam, preEnvHashes: await fileHashes(), accountHash: hash(account.user.email), ledger: [], enableOperations: {}, disableOperations: {}, enableSubmitCount: {}, disableSubmitCount: {}, keyCreateAttemptCount: 0,
      cloudMutations: {apiEnableRequests: 0, apiDisableRequests: 0, keyCreateRequests: 0, keyDeleteRequests: 0, appCheckPatch: 0, enforcement: 0, iam: 0, env: 0, deploy: 0},
      limitations: ['UNBOUND_SERVICE_ACCOUNT_SIDE_EFFECT = UNVERIFIED']}
    entry(result, 'PREFLIGHT_VERIFIED'); await save(result); console.log('C1B async correction preflight PASS; APIs DISABLED; PRIOR_OPERATION_ID=NOT_CAPTURED')
  } else {
    result = await load(); assert(apis.includes(service) || !service, 'SERVICE_NOT_ALLOWED')
    if (mode === '--submit-enable') {
      assert((result.enableSubmitCount[service] ?? 0) === 0, 'ENABLE_ALREADY_SUBMITTED')
      if (service === apis[0]) assert(result.status === 'READY_FOR_RECAPTCHA_ENABLE', 'RECAPTCHA_ENABLE_SEQUENCE')
      else assert(result.enableOperations[apis[0]]?.confirmedState === 'ENABLED', 'FIRST_API_NOT_CONFIRMED')
      assert(await state(service) === 'DISABLED', 'ENABLE_PRESTATE_NOT_DISABLED')
      result.enableSubmitCount[service] = 1; result.cloudMutations.apiEnableRequests++; const log = entry(result, 'ENABLE_SUBMIT', {service}); await save(result)
      try { const operation = await post('su', `/projects/${number}/services/${service}:enable`, {}); assert(/^operations\/[A-Za-z0-9._-]+$/.test(operation.name ?? ''), 'OPERATION_NAME_NOT_CAPTURED'); result.enableOperations[service] = {name: operation.name, submittedAt: log.at, done: operation.done === true, errorPresent: Boolean(operation.error)}; result.status = `ENABLE_SUBMITTED_${service}`; await save(result); console.log(`${service} enable submitted; operation captured`) }
      catch (error) { log.error = safeError(error); result.status = 'BLOCKED_ENABLE_SUBMIT_AMBIGUOUS'; await save(result); throw error }
    } else if (mode === '--poll') {
      assert(['enable', 'disable'].includes(action), 'POLL_ACTION_REQUIRED'); const operation = (action === 'enable' ? result.enableOperations : result.disableOperations)[service]; assert(operation?.name, 'OPERATION_NOT_CAPTURED')
      const current = await get('su', `/${operation.name}`); operation.pollCount = (operation.pollCount ?? 0) + 1; operation.lastPolledAt = now(); operation.done = current.done === true; operation.errorPresent = Boolean(current.error); operation.error = current.error ? {code: current.error.code ?? null, messageHash: hash(current.error.message ?? '')} : null
      entry(result, 'OPERATION_POLL', {service, action, done: operation.done, errorPresent: operation.errorPresent}); if (operation.errorPresent) result.status = `BLOCKED_${action.toUpperCase()}_OPERATION_ERROR`; await save(result); console.log(`${service} ${action} operation done=${operation.done} error=${operation.errorPresent}`); if (!operation.done || operation.errorPresent) process.exitCode = operation.errorPresent ? 2 : 3
    } else if (mode === '--read-state') {
      assert(['ENABLED', 'DISABLED'].includes(expected), 'EXPECTED_STATE_REQUIRED'); const collection = expected === 'ENABLED' ? result.enableOperations : result.disableOperations; const operation = collection[service]; assert(operation?.done && !operation.errorPresent, 'OPERATION_NOT_SUCCESSFULLY_DONE')
      const actual = await state(service); assert(actual === expected, 'SERVICE_STATE_READBACK_MISMATCH'); operation.confirmedState = actual; operation.confirmedAt = now(); entry(result, 'SERVICE_STATE_READBACK', {service, state: actual})
      if (expected === 'ENABLED') result.status = service === apis[0] ? 'READY_FOR_APP_CHECK_ENABLE' : 'READY_FOR_KEY_PRECHECK'; else result.status = 'ROLLBACK_IN_PROGRESS'
      await save(result); console.log(`${service} ${actual}`)
    } else if (mode === '--pre-key-check') {
      assert(apis.every(api => result.enableOperations[api]?.confirmedState === 'ENABLED'), 'APIS_NOT_CONFIRMED_ENABLED')
      const inventory = await keys(); const appCheck = await config(); const services = await enforcement(); assert(inventory.length === 0, 'PRE_KEY_COUNT_NOT_ZERO'); assert(!appCheck.siteKeyPresent && appCheck.tokenTtl === '3600s' && appCheck.minValidScore === 0.5, 'APP_CHECK_PRESTATE_MISMATCH'); assert(services.count === 0, 'ENFORCEMENT_PRESTATE_MISMATCH')
      result.preCreate = {keyCount: 0, appCheck, enforcement: services}; result.status = 'READY_FOR_EXACT_KEY_CREATE'; entry(result, 'PRE_KEY_CHECK_VERIFIED'); await save(result); console.log('C1B live key/config/enforcement pre-check PASS')
    } else if (mode === '--create-key') {
      assert(result.status === 'READY_FOR_EXACT_KEY_CREATE' && result.preCreate?.keyCount === 0, 'KEY_CREATE_SEQUENCE')
      assert(result.keyCreateAttemptCount === 0, 'KEY_CREATE_ALREADY_ATTEMPTED'); result.keyCreateAttemptCount = 1; result.cloudMutations.keyCreateRequests = 1; const log = entry(result, 'EXACT_KEY_CREATE_SUBMIT', {projectExplicit: true, argumentsHash: hash([displayName, 'WEB', 'score', ...domains, project])}); result.status = 'KEY_CREATE_SUBMITTED'; await save(result)
      const args = ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', gcloud, 'recaptcha', 'keys', 'create', '--web', `--display-name=${displayName}`, '--integration-type=score', `--domains=${domains.join(',')}`, '--format=json', `--project=${project}`]
      try { const response = await exec('powershell.exe', args, {cwd: root, encoding: 'utf8', windowsHide: true, timeout: 60000, maxBuffer: 5e6}); const created = JSON.parse(response.stdout); result.createResponse = {resourceHash: hash(created.name ?? ''), resourceSuffix: (created.name ?? '').slice(-6)}; result.status = 'KEY_CREATE_RETURNED'; log.outcome = 'RETURNED'; await save(result); console.log('Exact key create returned; safe resource evidence captured') }
      catch (error) { log.outcome = 'AMBIGUOUS_OR_ERROR'; log.error = safeError(error); result.status = 'KEY_CREATE_AMBIGUOUS_RECONCILIATION_REQUIRED'; await save(result); console.log('Exact key create ambiguous/error; do not retry; run read-only reconciliation'); process.exitCode = 2 }
    } else if (mode === '--reconcile-key') {
      assert(result.keyCreateAttemptCount === 1, 'KEY_CREATE_NOT_ATTEMPTED'); const inventory = await keys(); result.postCreateInventoryCount = inventory.length; entry(result, 'KEY_INVENTORY_RECONCILIATION', {count: inventory.length})
      if (inventory.length !== 1) { result.status = inventory.length === 0 ? 'BLOCKED_KEY_COUNT_ZERO_NO_RETRY' : 'BLOCKED_KEY_COUNT_UNEXPECTED'; await save(result); console.log(`Key reconciliation BLOCKED count=${inventory.length}`); process.exitCode = 2 }
      else { const key = await get('rc', `/${inventory[0].name}`); const summary = keySummary(key); result.keyReadBack = summary; result.keySpecificationExact = exactKey(summary); assert(result.keySpecificationExact, 'CREATED_KEY_SPEC_MISMATCH'); result.keyResult = result.status === 'KEY_CREATE_AMBIGUOUS_RECONCILIATION_REQUIRED' ? 'RECONCILED_SUCCESS' : 'DIRECT_SUCCESS'; result.status = 'KEY_VERIFIED'; await save(result); console.log(`Enterprise key verified; result=${result.keyResult}`) }
    } else if (mode === '--finalize') {
      assert(result.status === 'KEY_VERIFIED' && result.keySpecificationExact, 'KEY_NOT_VERIFIED'); const finalApiState = Object.fromEntries(await Promise.all(apis.map(async api => [api, await state(api)]))); assert(apis.every(api => finalApiState[api] === 'ENABLED'), 'FINAL_APIS_NOT_ENABLED')
      const inventory = await keys(); assert(inventory.length === 1, 'FINAL_KEY_COUNT'); const appCheck = await config(); assert(!appCheck.siteKeyPresent && appCheck.tokenTtl === '3600s' && appCheck.minValidScore === 0.5, 'FINAL_APP_CHECK_STATE'); const services = await enforcement(); assert(services.count === 0, 'FINAL_ENFORCEMENT_STATE')
      const finalIam = await iamSnapshot(); assert(finalIam.policyHash === result.preIam.policyHash && finalIam.boundGoogleManagedIdentitySetHash === result.preIam.boundGoogleManagedIdentitySetHash, 'IAM_CHANGED'); const finalEnvHashes = await fileHashes(); assert(canonical(finalEnvHashes) === canonical(result.preEnvHashes), 'ENV_CHANGED')
      result.finalApiState = finalApiState; result.finalKeyCount = 1; result.finalAppCheck = appCheck; result.finalEnforcement = services; result.finalIam = finalIam; result.finalEnvHashes = finalEnvHashes; result.finishedAt = now(); result.status = 'PASS'; result.finalGate = 'ELIGIBLE_FOR_INDEPENDENT_GATE_C1B_EXTERNAL_STATE_AUDIT'; entry(result, 'FINAL_SUCCESS_STATE_VERIFIED'); await save(result); console.log('GATE C1B ASYNC CORRECTION RETRY PASS')
    } else if (mode === '--submit-disable') {
      assert((result.disableSubmitCount[service] ?? 0) === 0, 'DISABLE_ALREADY_SUBMITTED'); assert(await state(service) === 'ENABLED', 'DISABLE_PRESTATE_NOT_ENABLED'); result.disableSubmitCount[service] = 1; result.cloudMutations.apiDisableRequests++; const log = entry(result, 'DISABLE_SUBMIT', {service}); await save(result)
      try { const operation = await post('su', `/projects/${number}/services/${service}:disable`, {disableDependentServices: false}); assert(/^operations\/[A-Za-z0-9._-]+$/.test(operation.name ?? ''), 'DISABLE_OPERATION_NAME_NOT_CAPTURED'); result.disableOperations[service] = {name: operation.name, submittedAt: log.at, done: operation.done === true, errorPresent: Boolean(operation.error)}; result.status = `DISABLE_SUBMITTED_${service}`; await save(result); console.log(`${service} disable submitted; operation captured`) }
      catch (error) { log.error = safeError(error); result.status = 'BLOCKED_DISABLE_SUBMIT_AMBIGUOUS'; await save(result); throw error }
    } else if (mode === '--finalize-blocked') {
      assert(result.keyCreateAttemptCount === 1 && result.postCreateInventoryCount === 0, 'BLOCKED_KEY_RECONCILIATION_MISSING')
      assert(apis.every(api => result.disableOperations[api]?.confirmedState === 'DISABLED'), 'ROLLBACK_NOT_CONFIRMED')
      const finalApiState = Object.fromEntries(await Promise.all(apis.map(async api => [api, await state(api)]))); assert(apis.every(api => finalApiState[api] === 'DISABLED'), 'FINAL_ROLLBACK_STATE')
      const finalIam = await iamSnapshot(); assert(finalIam.policyHash === result.preIam.policyHash && finalIam.boundGoogleManagedIdentitySetHash === result.preIam.boundGoogleManagedIdentitySetHash, 'IAM_CHANGED'); const finalEnvHashes = await fileHashes(); assert(canonical(finalEnvHashes) === canonical(result.preEnvHashes), 'ENV_CHANGED')
      result.finalApiState = finalApiState; result.finalKeyCount = 0; result.finalIam = finalIam; result.finalEnvHashes = finalEnvHashes; result.finishedAt = now(); result.status = 'BLOCKED_ROLLED_BACK'; result.finalGate = 'NOT_ELIGIBLE_FOR_INDEPENDENT_GATE_C1B_EXTERNAL_STATE_AUDIT'; result.failureDisposition = 'NO_RETRY_UNDER_HUMAN_APPROVAL_046'; entry(result, 'FINAL_BLOCKED_ROLLBACK_STATE_VERIFIED'); await save(result); console.log('GATE C1B ASYNC CORRECTION RETRY BLOCKED / ROLLED BACK')
    }
  }
} catch (error) { if (result) { result.lastFailure = safeError(error); await save(result) } throw error }
