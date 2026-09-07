import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const firebaseAuth = require('firebase-tools/lib/auth')
const { Client } = require('firebase-tools/lib/apiv2')

const projectId = 'actorlogy-pilot-kr-01'
const projectNumber = '157749312265'
const appId = '1:157749312265:web:4a1035e9f5fb5dda9c31d8'
const quotaHeaders = { 'x-goog-user-project': projectId }

function safeError(error) {
  return {
    status: Number.isInteger(error?.status) ? error.status : null,
    code: typeof error?.code === 'string' ? error.code : null,
    // Raw provider messages can contain account or token data.
    message: 'READ_FAILED_DETAILS_REDACTED',
  }
}

async function probe(run) {
  try {
    return { status: 'VERIFIED', value: await run() }
  } catch (error) {
    return { status: 'UNVERIFIED', error: safeError(error) }
  }
}

const account = firebaseAuth.getProjectDefaultAccount(process.cwd())
if (!account) {
  console.log(JSON.stringify({ status: 'BLOCKED', reason: 'NO_FIREBASE_CLI_ACCOUNT' }, null, 2))
  process.exitCode = 2
} else {
  firebaseAuth.setActiveAccount({}, account)
  process.env.GOOGLE_CLOUD_QUOTA_PROJECT = projectId

  const client = (urlPrefix, apiVersion) => new Client({ urlPrefix, apiVersion, auth: true })
  const resourceManager = client('https://cloudresourcemanager.googleapis.com', 'v1')
  const serviceUsage = client('https://serviceusage.googleapis.com', 'v1')
  const firebaseManagement = client('https://firebase.googleapis.com', 'v1beta1')
  const recaptcha = client('https://recaptchaenterprise.googleapis.com', 'v1')
  const appCheck = client('https://firebaseappcheck.googleapis.com', 'v1')

  const serviceState = async serviceName => {
    const response = await serviceUsage.get(`/projects/${projectNumber}/services/${serviceName}`, { headers: quotaHeaders })
    return { name: serviceName, state: response.body.state ?? null }
  }

  const result = {
    review: 'GATE_C1_READ_ONLY_EXTERNAL_STATE',
    observedAt: new Date().toISOString(),
    target: { projectId, projectNumber, appId },
    credentialHandling: 'Firebase CLI credentials used internally; account identifiers and tokens are not printed or persisted.',
    project: await probe(async () => {
      const response = await resourceManager.get(`/projects/${projectId}`, { headers: quotaHeaders })
      return {
        projectId: response.body.projectId,
        projectNumber: response.body.projectNumber,
        lifecycleState: response.body.lifecycleState,
      }
    }),
    webApps: await probe(async () => {
      const response = await firebaseManagement.get(`/projects/${projectId}/webApps`, { headers: quotaHeaders })
      return (response.body.apps ?? []).map(app => ({
        name: app.name ?? null,
        appId: app.appId ?? null,
        displayName: app.displayName ?? null,
        state: app.state ?? null,
      }))
    }),
    serviceUsage: {
      recaptchaEnterprise: await probe(() => serviceState('recaptchaenterprise.googleapis.com')),
      firebaseAppCheck: await probe(() => serviceState('firebaseappcheck.googleapis.com')),
    },
    recaptchaKeys: await probe(async () => {
      const response = await recaptcha.get(`/projects/${projectId}/keys`, {
        headers: quotaHeaders,
        queryParams: { pageSize: '100' },
      })
      return {
        count: (response.body.keys ?? []).length,
        nextPageTokenPresent: Boolean(response.body.nextPageToken),
        keys: (response.body.keys ?? []).map(key => ({
          name: key.name ?? null,
          displayName: key.displayName ?? null,
          platform: key.webSettings ? 'WEB' : key.androidSettings ? 'ANDROID' : key.iosSettings ? 'IOS' : 'OTHER',
          integrationType: key.webSettings?.integrationType ?? null,
          allowAllDomains: key.webSettings?.allowAllDomains === true,
          allowedDomains: key.webSettings?.allowedDomains ?? [],
        })),
      }
    }),
    appCheck: {
      enterpriseConfig: await probe(async () => {
        const response = await appCheck.get(`/projects/${projectNumber}/apps/${appId}/recaptchaEnterpriseConfig`, { headers: quotaHeaders })
        return {
          registered: true,
          name: response.body.name ?? null,
          tokenTtl: response.body.tokenTtl ?? null,
          siteKeyPresent: Boolean(response.body.siteKey),
          minValidScore: response.body.riskAnalysis?.minValidScore ?? null,
        }
      }),
      services: await probe(async () => {
        const response = await appCheck.get(`/projects/${projectNumber}/services`, { headers: quotaHeaders })
        return (response.body.services ?? []).map(service => ({
          name: service.name,
          enforcementMode: service.enforcementMode ?? null,
        }))
      }),
    },
    iam: {
      currentAccountRoles: await probe(async () => {
        const response = await resourceManager.post(`/projects/${projectId}:getIamPolicy`, {}, { headers: quotaHeaders })
        const member = `user:${account.user.email}`
        return (response.body.bindings ?? [])
          .filter(binding => (binding.members ?? []).includes(member))
          .map(binding => binding.role)
          .sort()
      }),
      requiredPermissionPreflight: await probe(async () => {
        const requested = [
          'serviceusage.services.enable',
          'recaptchaenterprise.keys.create',
          'recaptchaenterprise.keys.get',
          'recaptchaenterprise.keys.list',
          'recaptchaenterprise.keys.update',
          'firebaseappcheck.recaptchaEnterpriseConfig.get',
          'firebaseappcheck.recaptchaEnterpriseConfig.update',
          'firebaseappcheck.services.get',
          'firebaseappcheck.services.update',
        ]
        const response = await resourceManager.post(`/projects/${projectId}:testIamPermissions`, { permissions: requested }, { headers: quotaHeaders })
        const granted = response.body.permissions ?? []
        return {
          requested,
          granted,
          allGranted: requested.every(permission => granted.includes(permission)),
        }
      }),
    },
  }

  console.log(JSON.stringify(result, null, 2))
}
