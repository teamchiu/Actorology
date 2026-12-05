import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)

if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST ||
    process.env.GCLOUD_PROJECT !== 'demo-actorology-step2f' ||
    process.env.ACTOROLOGY_CANONICAL_WRITE_ENABLED !== 'true') {
  throw new Error('REAUDIT_TRANSACTION_PROBE_EMULATOR_ONLY_GUARD_FAILED')
}

const helpers = require('../functions/lib/helpers.js')
const rateLimit = require('../functions/lib/rateLimit.js')
const coordinator = require('../functions/lib/writePath/canonicalWriteCoordinator.js')
const { meRouter } = require('../functions/lib/routes/me.js')

const originalDb = helpers.db
const originalRateLimit = rateLimit.assertRateLimit
const originalCoordinator = coordinator.coordinateEmulatorCanonicalWrite
let transactionEntered = 0
let stagedLegacyCreates = 0
let legacySuccessfulCommits = 0
let canonicalInvocations = 0
let canonicalDatastoreAccesses = 0
let responseSent = false
let nextError = null

const absent = { exists: false, data: () => undefined }
const validConsent = {
  exists: true,
  data: () => ({ accepted: true, acceptedAt: '2026-08-19T00:00:00.000Z', consentType: 'daily_check_privacy', consentVersion: 'v1' }),
}
const checkinRef = { get: async () => absent }
const fakeFirestore = {
  doc(path) {
    if (path.includes('/consents/v1')) return { get: async () => validConsent }
    if (path.startsWith('checkins/')) return checkinRef
    if (path.startsWith('actor_health_records/')) return { get: async () => absent }
    throw new Error(`UNEXPECTED_DOCUMENT_PATH:${path}`)
  },
  collection(path) {
    if (path !== 'checkins') {
      canonicalDatastoreAccesses += 1
      throw new Error(`UNEXPECTED_COLLECTION_PATH:${path}`)
    }
    const query = {
      where() { return query },
      orderBy() { return query },
      limit() { return query },
      async get() { return { docs: [] } },
    }
    return query
  },
  async runTransaction(callback) {
    transactionEntered += 1
    await callback({
      get: async () => absent,
      create: () => { stagedLegacyCreates += 1 },
    })
    throw new Error('SYNTHETIC_LEGACY_TRANSACTION_COMMIT_REJECTED')
  },
}

try {
  helpers.db = () => fakeFirestore
  rateLimit.assertRateLimit = async () => undefined
  coordinator.coordinateEmulatorCanonicalWrite = async () => {
    canonicalInvocations += 1
    canonicalDatastoreAccesses += 1
    throw new Error('CANONICAL_MUST_NOT_BE_INVOKED')
  }

  const layer = meRouter.stack.find(item => item.route?.path === '/me/daily-check' && item.route.methods.post)
  if (!layer) throw new Error('DAILY_CHECK_ROUTE_NOT_FOUND')
  const handler = layer.route.stack[0].handle
  const req = {
    body: {
      productionId: 'demo_project_alpha',
      answers: { perceivedRecovery: 4, fatigue: 2, mentalTension: 2, energyLevel: 4, focusArea: 'none', sceneDemand: 2 },
      canonicalSubmission: {
        kind: 'CLIENT_SUBMISSION',
        contractId: 'ACRDC-001',
        contractVersion: 'ACRDC-0.1-DRAFT',
        registryVersion: 'AMR-1.0-DRAFT',
        submissionId: 'synthetic_reaudit_transaction_failure',
        requestedProjectId: 'demo_project_alpha',
        productionDayKey: '2026-08-19',
        questionnaireVersion: 'ASDC-Q-0.1',
        idempotencyKey: 'reaudit-transaction-failure-0001',
        clientSubmittedAt: '2026-08-19T00:00:00.000Z',
        responses: [{ questionId: 'ASDC-SLP-01', fieldName: 'sleep_duration_min', responseState: 'ANSWERED', value: 480 }],
      },
    },
  }
  const res = {
    locals: {
      uid: 'synthetic_reaudit_transaction_actor',
      requestId: 'synthetic-reaudit-transaction-request',
      requesterProfile: { uid: 'synthetic_reaudit_transaction_actor', role: 'actor', status: 'approved', productionIds: ['demo_project_alpha'] },
    },
    status() { return res },
    json() { responseSent = true; return res },
  }
  await handler(req, res, error => { nextError = error })

  const pass = transactionEntered === 1 && stagedLegacyCreates === 1 && legacySuccessfulCommits === 0 &&
    canonicalInvocations === 0 && canonicalDatastoreAccesses === 0 && !responseSent &&
    nextError?.message === 'SYNTHETIC_LEGACY_TRANSACTION_COMMIT_REJECTED'
  if (!pass) throw new Error('TRANSACTION_FAILURE_ORDERING_PROBE_FAILED')
  console.log(JSON.stringify({
    suite: 'STEP_2F_INDEPENDENT_REAUDIT_TRANSACTION_FAILURE',
    executionBoundary: 'ROUTE_ISOLATION_FAULT_INJECTION_UNDER_EMULATOR_ENV',
    dataClass: 'SYNTHETIC_ONLY',
    legacyValidationPassed: stagedLegacyCreates === 1,
    transactionEntered,
    stagedLegacyCreates,
    injectedFailure: nextError?.message,
    legacySuccessfulCommits,
    canonicalInvocations,
    canonicalDatastoreAccesses,
    responseSent,
    pass,
  }, null, 2))
} finally {
  helpers.db = originalDb
  rateLimit.assertRateLimit = originalRateLimit
  coordinator.coordinateEmulatorCanonicalWrite = originalCoordinator
}
