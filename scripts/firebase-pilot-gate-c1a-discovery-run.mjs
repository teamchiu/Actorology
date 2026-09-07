import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import { readFile, writeFile, mkdir, access } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const project = 'actorlogy-pilot-kr-01'
const number = '157749312265'
const app = '1:157749312265:web:4a1035e9f5fb5dda9c31d8'
const parent = 'c31a32dc58b83561c5e7e21d217a92b0f6ff0fc2'
const branch = 'audit/gate-c1a-external-state-discovery-v0.1'
const approval = 'docs/actorlogy/HUMAN-APPROVAL-043_v1.0.0_Gate-C1A-External-State-Discovery.md'
const dir = path.join(root, 'artifacts/firebase-pilot-gate-c1a-discovery')
const output = path.join(dir, 'gate-c1a-external-state-discovery.v0.1.json')
const apis = ['firebaseappcheck.googleapis.com', 'recaptchaenterprise.googleapis.com']
const configPath = `/projects/${number}/apps/${app}/recaptchaEnterpriseConfig`
const requestedPermissions = [
  'serviceusage.services.enable', 'serviceusage.services.disable', 'servicemanagement.services.bind',
  'recaptchaenterprise.keys.create', 'recaptchaenterprise.keys.get', 'recaptchaenterprise.keys.list',
  'recaptchaenterprise.keys.update', 'recaptchaenterprise.keys.delete',
  'firebaseappcheck.recaptchaEnterpriseConfig.get', 'firebaseappcheck.recaptchaEnterpriseConfig.update',
  'firebaseappcheck.services.get',
]
const assert = (ok, code) => { if (!ok) throw new Error(code) }
const canonical = value => JSON.stringify(value, (_, v) => v && typeof v === 'object' && !Array.isArray(v)
  ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v)
const hash = value => createHash('sha256').update(typeof value === 'string' ? value : canonical(value)).digest('hex')
const sort = values => values.sort((a, b) => canonical(a).localeCompare(canonical(b)))
const safeError = e => ({ httpStatus: Number.isInteger(e?.status) ? e.status : null,
  reason: /^[A-Z][A-Z0-9_]+$/.test(e?.message ?? '') ? e.message : 'REQUEST_FAILED_REDACTED' })
const origin = {
  su: 'https://serviceusage.googleapis.com', rm: 'https://cloudresourcemanager.googleapis.com',
  iam: 'https://iam.googleapis.com', fb: 'https://firebase.googleapis.com',
  rc: 'https://recaptchaenterprise.googleapis.com', ac: 'https://firebaseappcheck.googleapis.com',
}
// Closed transport allowlist: no generic write capability, no cascade disable.
function permitted(service, method, resource, body, mutate) {
  if (method === 'GET') {
    if (service === 'su') return apis.some(api => resource === `/projects/${number}/services/${api}`) || /^\/operations\/[a-zA-Z0-9._-]+$/.test(resource)
    if (service === 'rm') return resource === `/projects/${project}`
    if (service === 'iam') return resource === `/projects/${project}/serviceAccounts`
    if (service === 'fb') return resource === `/projects/${project}/webApps`
    if (service === 'rc') return resource === `/projects/${project}/keys` || new RegExp(`^/projects/${project}/keys/[a-zA-Z0-9_-]+$`).test(resource)
    if (service === 'ac') return resource === configPath || resource === `/projects/${number}/services` ||
      new RegExp(`^/projects/${number}/services/[a-zA-Z0-9.-]+(?:/resourcePolicies(?:/[a-zA-Z0-9_-]+)?)?$`).test(resource)
  }
  if (method !== 'POST') return false
  if (service === 'rm') return [`/projects/${project}:getIamPolicy`, `/projects/${project}:testIamPermissions`].includes(resource)
  return mutate && service === 'su' && apis.some(api =>
    (resource === `/projects/${number}/services/${api}:enable` && canonical(body) === '{}') ||
    (resource === `/projects/${number}/services/${api}:disable` && canonical(body) === canonical({ disableDependentServices: false })))
}

if (process.argv.includes('--self-test')) {
  let checks = 0
  for (const api of apis) {
    for (const action of ['enable', 'disable']) {
      const body = action === 'enable' ? {} : { disableDependentServices: false }
      assert(permitted('su', 'POST', `/projects/${number}/services/${api}:${action}`, body, true), 'VALID_MUTATION_DENIED'); checks++
      assert(!permitted('su', 'POST', `/projects/${number}/services/${api}:${action}`, body, false), 'READ_ONLY_ESCAPE'); checks++
    }
  }
  for (const [service, method, resource, body] of [
    ['ac', 'PATCH', configPath, {}], ['rc', 'POST', `/projects/${project}/keys`, {}],
    ['rc', 'DELETE', `/projects/${project}/keys/example`, {}], ['rc', 'PATCH', `/projects/${project}/keys/example`, {}],
    ['rm', 'POST', `/projects/${project}:setIamPolicy`, {}],
    ['su', 'POST', `/projects/${number}/services/iam.googleapis.com:enable`, {}],
    ['su', 'POST', `/projects/999/services/${apis[0]}:enable`, {}],
    ['su', 'POST', `/projects/${number}/services/${apis[0]}:disable`, { disableDependentServices: true }],
    ['ac', 'PATCH', `/projects/${number}/services/firestore.googleapis.com`, {}],
    ['ac', 'GET', '/projects/999/services', {}],
  ]) { assert(!permitted(service, method, resource, body, true), 'FORBIDDEN_REQUEST_ALLOWED'); checks++ }
  console.log(`C1A synthetic transport safety PASS (${checks} checks; no network)`)
} else {
  const argIndex = process.argv.indexOf('--project')
  assert(argIndex >= 0 && process.argv[argIndex + 1] === project, 'EXACT_PROJECT_ARGUMENT_REQUIRED')
  const execute = process.argv.includes('--discover-and-restore')
  assert(execute || process.argv.includes('--preflight'), 'MODE_REQUIRED')
  assert(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim() === parent, 'PARENT_MISMATCH')
  assert(execFileSync('git', ['branch', '--show-current'], { cwd: root, encoding: 'utf8' }).trim() === branch, 'BRANCH_MISMATCH')
  const authText = await readFile(path.join(root, approval), 'utf8')
  assert(authText.includes('Status: ACTIVE') && authText.includes(parent), 'APPROVAL_NOT_ACTIVE')
  // Completed execution evidence must never be silently overwritten/replayed.
  let previous
  if (execute) {
    try { previous = JSON.parse(await readFile(output, 'utf8')) } catch (e) { if (e.code !== 'ENOENT') throw e }
    if (previous?.mutationAttempts?.length) {
      assert(previous.status === 'BLOCKED', 'PRIOR_RUN_NOT_BLOCKED')
      assert(apis.every(api => previous.postApiState?.[api] === 'DISABLED'), 'PRIOR_RUN_NOT_RESTORED')
    }
  }
  const require = createRequire(import.meta.url)
  const auth = require('firebase-tools/lib/auth')
  const { Client } = require('firebase-tools/lib/apiv2')
  const account = auth.getProjectDefaultAccount(root)
  assert(account, 'NO_EXISTING_ACCOUNT')
  auth.setActiveAccount({}, account)
  const clients = Object.fromEntries(Object.entries(origin).map(([key, urlPrefix]) => [key, new Client({ urlPrefix, apiVersion: key === 'fb' ? 'v1beta1' : 'v1', auth: true })]))
  const result = { gate: 'C1A', authority: 'HUMAN-APPROVAL-043', parent, branch, startedAt: new Date().toISOString(),
    target: { projectId: project, projectNumber: number, appId: app }, status: 'IN_PROGRESS', mode: execute ? 'DISCOVER_AND_RESTORE' : 'PREFLIGHT',
    mutationAttempts: [], readFailures: [], requestLedger: [], forbiddenMutationCount: 0,
    priorRestoredAttempt: previous?.mutationAttempts?.length ? {
      evidenceHash: hash(previous), status: previous.status, postApiState: previous.postApiState,
      attempts: previous.mutationAttempts.map(({ api, action, status }) => ({ api, action, status })),
    } : null }
  const persist = async () => { await mkdir(dir, { recursive: true }); await writeFile(output, JSON.stringify(result, null, 2) + '\n') }
  async function call(service, method, resource, body = {}, queryParams = {}) {
    assert(permitted(service, method, resource, body, execute), 'TRANSPORT_SCOPE_DENIED')
    const entry = { at: new Date().toISOString(), service, method, resource }
    result.requestLedger.push(entry)
    try {
      const opts = { headers: { 'x-goog-user-project': project }, queryParams, timeout: 30000 }
      const response = method === 'GET' ? await clients[service].get(resource, opts) : await clients[service].post(resource, body, opts)
      entry.status = response.status ?? 200
      return response.body
    } catch (e) { entry.error = safeError(e); throw e }
  }
  async function pages(service, resource, field) {
    const all = []; let pageToken; const seen = new Set()
    do {
      const response = await call(service, 'GET', resource, {}, { pageSize: '100', ...(pageToken ? { pageToken } : {}) })
      all.push(...(response[field] ?? [])); pageToken = response.nextPageToken
      assert(!pageToken || !seen.has(pageToken), 'PAGINATION_LOOP'); seen.add(pageToken)
    } while (pageToken)
    return all
  }
  async function states() {
    return Object.fromEntries(await Promise.all(apis.map(async api => [api, (await call('su', 'GET', `/projects/${number}/services/${api}`)).state])))
  }
  const googleManaged = member => /^serviceAccount:service-157749312265@gcp-sa-[a-z0-9-]+\.iam\.gserviceaccount\.com$/.test(member) ||
    member === 'serviceAccount:157749312265@cloudservices.gserviceaccount.com'
  async function iamSnapshot() {
    const policy = await call('rm', 'POST', `/projects/${project}:getIamPolicy`, { options: { requestedPolicyVersion: 3 } })
    let accounts = []; let serviceAccountList = 'VERIFIED'
    try { accounts = await pages('iam', `/projects/${project}/serviceAccounts`, 'accounts') }
    catch (e) { serviceAccountList = `UNVERIFIED_HTTP_${Number.isInteger(e?.status) ? e.status : 'ERROR'}` }
    const bindings = sort((policy.bindings ?? []).map(b => ({ role: b.role,
      conditionHash: b.condition ? hash(b.condition) : null,
      members: sort((b.members ?? []).map(member => ({ hash: hash(member), googleManaged: googleManaged(member) }))) })))
    const serviceAccounts = sort(accounts.map(a => ({ identityHash: hash(a.email), uniqueIdHash: hash(a.uniqueId ?? ''),
      googleManaged: googleManaged(`serviceAccount:${a.email}`), disabled: a.disabled === true })))
    const boundGoogleManagedIdentityHashes = sort((policy.bindings ?? []).flatMap(b => (b.members ?? []))
      .filter(googleManaged).map(member => hash(member)))
    return { bindings, bindingsHash: hash(bindings), serviceAccountList, serviceAccounts,
      serviceAccountsHash: serviceAccountList === 'VERIFIED' ? hash(serviceAccounts) : null,
      boundGoogleManagedIdentityHashes, boundGoogleManagedIdentityHashesHash: hash(boundGoogleManagedIdentityHashes),
      auditConfigsHash: hash(policy.auditConfigs ?? []),
      currentAccountHash: hash(account.user.email),
      currentAccountUnconditionalOwner: (policy.bindings ?? []).some(b => b.role === 'roles/owner' && !b.condition && b.members?.includes(`user:${account.user.email}`)) }
  }
  async function readProbe(name, run) {
    try { return await run() } catch (e) { const failure = { name, ...safeError(e) }; result.readFailures.push(failure); return { classification: 'OTHER', error: failure } }
  }
  async function discovery() {
    const keys = await readProbe('KEYS', async () => {
      const listed = await pages('rc', `/projects/${project}/keys`, 'keys')
      const details = []
      for (const key of listed) {
        const k = await call('rc', 'GET', `/${key.name}`)
        details.push({ name: k.name, displayName: k.displayName ?? null, platform: k.webSettings ? 'WEB' : k.androidSettings ? 'ANDROID' : k.iosSettings ? 'IOS' : 'OTHER',
          integrationType: k.webSettings?.integrationType ?? null, allowedDomains: k.webSettings?.allowedDomains ?? [],
          allowAllDomains: k.webSettings?.allowAllDomains ?? false, testingSettings: k.testingOptions ?? null, rawConfigHash: hash(k) })
      }
      return { count: details.length, keys: sort(details) }
    })
    const config = await readProbe('CONFIG', async () => {
      try {
        const c = await call('ac', 'GET', configPath)
        return { classification: c.siteKey ? 'CONFIGURED' : 'UNCONFIGURED/EMPTY', resource: configPath.slice(1),
          siteKeyPresent: Boolean(c.siteKey), siteKeySuffix: c.siteKey ? c.siteKey.slice(-4) : null,
          siteKeyHash: c.siteKey ? hash(c.siteKey) : null, tokenTtl: c.tokenTtl ?? null,
          minValidScore: c.riskAnalysis?.minValidScore ?? null, rawConfigHash: hash(c) }
      } catch (e) { if (e.status === 404) return { classification: 'NOT_FOUND', httpStatus: 404, resource: configPath.slice(1) }; throw e }
    })
    const enforcement = await readProbe('ENFORCEMENT', async () => {
      const listed = await pages('ac', `/projects/${number}/services`, 'services')
      const details = []
      for (const item of listed) {
        const s = await call('ac', 'GET', `/${item.name}`)
        details.push({ name: s.name, enforcementMode: s.enforcementMode ?? null,
          baselineProtection: s.baselineProtection ?? null, replayProtection: s.replayProtection ?? null, rawConfigHash: hash(s) })
      }
      // Official v1 ResourcePolicy currently supports oauth2 only; others are N/A, not inferred empty.
      const policies = await pages('ac', `/projects/${number}/services/oauth2.googleapis.com/resourcePolicies`, 'resourcePolicies')
      const policyDetails = []
      for (const item of policies) {
        const p = await call('ac', 'GET', `/${item.name}`)
        policyDetails.push({ name: p.name, targetResourceHash: hash(p.targetResource ?? ''), enforcementMode: p.enforcementMode ?? null, rawConfigHash: hash(p) })
      }
      return { services: sort(details), resourcePolicySupportedService: 'oauth2.googleapis.com', resourcePolicies: sort(policyDetails) }
    })
    return { keys, config, enforcement }
  }
  async function transition(api, action) {
    const item = { api, action, startedAt: new Date().toISOString() }; result.mutationAttempts.push(item)
    await persist() // write-ahead journal permits recovery after process termination
    try {
      let op = await call('su', 'POST', `/projects/${number}/services/${api}:${action}`, action === 'disable' ? { disableDependentServices: false } : {})
      const deadline = Date.now() + 120000
      while (!op.done) {
        assert(Date.now() < deadline, 'OPERATION_TIMEOUT')
        await new Promise(resolve => setTimeout(resolve, 2000))
        op = await call('su', 'GET', `/${op.name}`)
      }
      assert(!op.error, 'OPERATION_ERROR')
      item.readBack = (await call('su', 'GET', `/projects/${number}/services/${api}`)).state
      assert(item.readBack === (action === 'enable' ? 'ENABLED' : 'DISABLED'), 'STATE_READBACK_MISMATCH')
      item.status = 'VERIFIED'; console.log(`${api} ${item.readBack}`)
    } catch (e) { item.status = 'FAILED'; item.error = safeError(e); throw e }
    finally { await persist() }
  }
  let armed = false
  try {
    result.preApiState = await states()
    assert(apis.every(api => result.preApiState[api] === 'DISABLED'), 'PRESTATE_NOT_BOTH_DISABLED_STOP')
    const p = await call('rm', 'GET', `/projects/${project}`)
    assert(p.projectId === project && String(p.projectNumber) === number && p.lifecycleState === 'ACTIVE', 'IDENTITY_MISMATCH')
    const apps = await pages('fb', `/projects/${project}/webApps`, 'apps')
    assert(apps.some(a => a.appId === app && a.displayName === 'Actorlogy Pilot Web' && a.state === 'ACTIVE'), 'APP_IDENTITY_MISMATCH')
    result.identityVerified = true
    result.preIam = await iamSnapshot()
    assert(result.preIam.currentAccountUnconditionalOwner, 'CURRENT_ACCOUNT_NOT_OWNER')
    // Official role/permission index was checked separately on 2026-09-07.
    // A live IAM roles.get call is not required and returned 403 in preflight.
    result.ownerRoleEvidence = { checkedOn: '2026-09-07', role: 'roles/owner',
      sources: [
        'https://docs.cloud.google.com/service-usage/docs/access-control',
        'https://docs.cloud.google.com/iam/docs/roles-permissions/servicemanagement',
        'https://docs.cloud.google.com/iam/docs/roles-permissions/recaptchaenterprise',
        'https://docs.cloud.google.com/iam/docs/roles-permissions/firebase',
      ], requestedPermissions: Object.fromEntries(requestedPermissions.map(p => [p, true])) }
    result.permissionTest = await call('rm', 'POST', `/projects/${project}:testIamPermissions`, { permissions: requestedPermissions })
    result.localEnvHashes = {}
    for (const name of ['.env', '.env.pilot', '.env.example', '.env.development', '.env.production']) {
      try { await access(path.join(root, name)); result.localEnvHashes[name] = hash(await readFile(path.join(root, name), 'utf8')) } catch (e) { if (e.code !== 'ENOENT') throw e }
    }
    await persist()
    if (execute) {
      armed = true
      for (const api of apis) await transition(api, 'enable')
      result.firstDiscovery = await discovery()
      result.enabledIam = await iamSnapshot()
      result.finalEnabledDiscovery = await discovery()
      result.discoveredStateUnchanged = hash(result.firstDiscovery) === hash(result.finalEnabledDiscovery)
    }
  } catch (e) { result.failure = safeError(e) }
  finally {
    if (armed) {
      // Restoration is attempted for BOTH approved APIs even after failed/uncertain enable.
      for (const api of apis) {
        try { await transition(api, 'disable') } catch { /* Recorded; continue restoring the other API. */ }
      }
      result.postApiState = await readProbe('POST_API_STATE', states)
      result.postIam = await readProbe('POST_IAM', iamSnapshot)
    }
    result.finishedAt = new Date().toISOString()
    result.status = result.failure || result.readFailures.length ? 'BLOCKED' : execute ? 'DISCOVERY_RECORDED_PENDING_AUDIT' : 'PREFLIGHT_PASS'
    await persist()
    console.log(JSON.stringify({ status: result.status, failure: result.failure ?? null, preApiState: result.preApiState, postApiState: result.postApiState, readFailures: result.readFailures }))
    if (result.status === 'BLOCKED') process.exitCode = 2
  }
}
