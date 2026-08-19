import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { applicationDefault, deleteApp, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

const require = createRequire(import.meta.url)
const { validateCanonicalSubmission } = require('../functions/lib/writePath/canonicalValidator.js')

const projectId = 'demo-actorology-step2f'
const apiUrl = `http://127.0.0.1:5001/${projectId}/asia-northeast3/api/me/daily-check`
const password = 'Synthetic-Reaudit-Only!'
const canonicalCollection = '__emulator_canonical_daily_checks'
const idempotencyCollection = '__emulator_canonical_idempotency'
const users = []
const idempotencyIds = new Set()
const runId = Date.now().toString()

if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST ||
    process.env.GCLOUD_PROJECT !== projectId || process.env.ACTOROLOGY_CANONICAL_WRITE_ENABLED !== 'true') {
  throw new Error('REAUDIT_ENABLED_EMULATOR_ONLY_GUARD_FAILED')
}

if (!getApps().length) initializeApp({ credential: applicationDefault(), projectId })
const firestore = getFirestore()
const auth = getAuth()

function canonical(key, overrides = {}) {
  return {
    kind: 'CLIENT_SUBMISSION',
    contractId: 'ACRDC-001',
    contractVersion: 'ACRDC-0.1-DRAFT',
    registryVersion: 'AMR-1.0-DRAFT',
    submissionId: `synthetic_reaudit_${key.replaceAll('-', '_')}`,
    requestedProjectId: 'demo_project_alpha',
    productionDayKey: '2026-08-19',
    questionnaireVersion: 'ASDC-Q-0.1',
    idempotencyKey: key,
    clientSubmittedAt: '2026-08-19T00:00:00.000Z',
    responses: [{
      questionId: 'ASDC-SLP-01',
      fieldName: 'sleep_duration_min',
      responseState: 'ANSWERED',
      value: 480,
    }],
    ...overrides,
  }
}

function legacyBody(canonicalSubmission, overrides = {}) {
  return {
    productionId: canonicalSubmission.requestedProjectId,
    answers: {
      perceivedRecovery: 4,
      fatigue: 2,
      mentalTension: 2,
      energyLevel: 4,
      focusArea: 'none',
      sceneDemand: 2,
    },
    canonicalSubmission,
    ...overrides,
  }
}

function idempotencyId(uid, submission) {
  const scope = [uid, submission.requestedProjectId, submission.productionDayKey,
    submission.questionnaireVersion, submission.idempotencyKey].join('|')
  const id = createHash('sha256').update(scope).digest('hex')
  idempotencyIds.add(id)
  return id
}

async function seedUser(label, projects = ['demo_project_alpha']) {
  const uid = `synthetic_reaudit_${label}_${runId}`
  const email = `${uid}@actorology.invalid`
  await auth.createUser({ uid, email, password })
  await firestore.doc(`users/${uid}`).set({ role: 'actor', status: 'approved', productionIds: projects })
  await firestore.doc(`users/${uid}/consents/v1`).set({
    accepted: true,
    acceptedAt: '2026-08-19T00:00:00.000Z',
    consentType: 'daily_check_privacy',
    consentVersion: 'v1',
  })
  const response = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=synthetic', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  })
  const body = await response.json()
  if (!body.idToken) throw new Error(`SYNTHETIC_AUTH_FAILED:${label}:${response.status}`)
  users.push(uid)
  return { uid, token: body.idToken }
}

async function post(body, token) {
  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  })
  return { status: response.status, body: await response.json() }
}

async function counts(uid) {
  const [legacy, candidate] = await Promise.all([
    firestore.collection('checkins').where('userId', '==', uid).get(),
    firestore.collection(canonicalCollection).where('authenticatedActorId', '==', uid).get(),
  ])
  return { legacy: legacy.size, canonical: candidate.size }
}

function assert(condition, code) {
  if (!condition) throw new Error(code)
}

async function candidateOnlyCount() {
  const candidates = await firestore.collection(canonicalCollection).get()
  let count = 0
  for (const candidate of candidates.docs) {
    const actorId = candidate.data().authenticatedActorId
    const legacy = await firestore.collection('checkins').where('userId', '==', actorId).limit(1).get()
    if (legacy.empty) count += 1
  }
  return count
}

const results = []

try {
  {
    const user = await seedUser('ewaa001')
    const submission = canonical(`reaudit-ewaa001-${runId}`, {
      responses: [{ questionId: 'ASDC-SLP-01', fieldName: 'sleep_duration_min', responseState: 'ANSWERED', value: 481 }],
    })
    idempotencyId(user.uid, submission)
    const result = await post(legacyBody(submission, {
      answers: { perceivedRecovery: 0, fatigue: 2, mentalTension: 2, energyLevel: 4, focusArea: 'none', sceneDemand: 2 },
    }), user.token)
    const after = await counts(user.uid)
    assert(result.status === 400 && result.body.error_code === 'INVALID_DAILY_CHECK_perceivedRecovery', 'EWAA001_HTTP_FAILED')
    assert(after.legacy === 0 && after.canonical === 0, 'EWAA001_RECORD_COUNT_FAILED')
    results.push({ probe: 'EWAA-001_MUTATED_VALID_CANONICAL_INVALID_LEGACY', httpStatus: result.status, errorCode: result.body.error_code, ...after, pass: true })
  }

  {
    const user = await seedUser('duplicate_invalid')
    const submission = canonical(`reaudit-duplicate-invalid-${runId}`)
    idempotencyId(user.uid, submission)
    const body = legacyBody(submission, {
      answers: { perceivedRecovery: 0, fatigue: 2, mentalTension: 2, energyLevel: 4, focusArea: 'none', sceneDemand: 2 },
    })
    const attempts = [await post(body, user.token), await post(body, user.token)]
    const after = await counts(user.uid)
    assert(attempts.every(item => item.status === 400), 'DUPLICATE_INVALID_HTTP_FAILED')
    assert(after.legacy === 0 && after.canonical === 0, 'DUPLICATE_INVALID_RECORD_COUNT_FAILED')
    results.push({ probe: 'INVALID_LEGACY_DUPLICATE_IDEMPOTENCY_KEY', httpStatuses: attempts.map(item => item.status), ...after, pass: true })
  }

  {
    const user = await seedUser('concurrent_invalid')
    const submission = canonical(`reaudit-concurrent-invalid-${runId}`)
    idempotencyId(user.uid, submission)
    const body = legacyBody(submission, {
      answers: { perceivedRecovery: 0, fatigue: 2, mentalTension: 2, energyLevel: 4, focusArea: 'none', sceneDemand: 2 },
    })
    const attempts = await Promise.all([post(body, user.token), post(body, user.token)])
    const after = await counts(user.uid)
    assert(attempts.every(item => item.status >= 400), 'CONCURRENT_INVALID_HTTP_FAILED')
    assert(after.legacy === 0 && after.canonical === 0, 'CONCURRENT_INVALID_RECORD_COUNT_FAILED')
    results.push({ probe: 'TWO_CONCURRENT_INVALID_LEGACY_REQUESTS', httpStatuses: attempts.map(item => item.status).sort(), ...after, pass: true })
  }

  {
    const requestedProjectId = 'production-project-attempt'
    const user = await seedUser('nondemo_request', [requestedProjectId])
    const submission = canonical(`reaudit-nondemo-invalid-${runId}`, { requestedProjectId })
    idempotencyId(user.uid, submission)
    const result = await post(legacyBody(submission, {
      answers: { perceivedRecovery: 0, fatigue: 2, mentalTension: 2, energyLevel: 4, focusArea: 'none', sceneDemand: 2 },
    }), user.token)
    const after = await counts(user.uid)
    assert(result.status === 400 && after.legacy === 0 && after.canonical === 0, 'NONDEMO_INVALID_FAILED')
    results.push({ probe: 'INVALID_LEGACY_NON_DEMO_REQUESTED_PROJECT', requestedProjectId, httpStatus: result.status, ...after, pass: true })
  }

  {
    const user = await seedUser('success')
    const submission = canonical(`reaudit-success-${runId}`)
    idempotencyId(user.uid, submission)
    const result = await post(legacyBody(submission), user.token)
    const after = await counts(user.uid)
    const publicKeys = Object.keys(result.body).sort()
    assert(result.status === 200 && after.legacy === 1 && after.canonical === 1, 'SUCCESS_COUNTS_FAILED')
    assert(!publicKeys.includes('canonical'), 'SUCCESS_PUBLIC_CONTRACT_EXPANDED')
    results.push({ probe: 'LEGACY_SUCCESS_CANONICAL_SUCCESS', httpStatus: result.status, publicKeys, ...after, pass: true })
  }

  {
    const user = await seedUser('canonical_failure')
    const submission = canonical(`reaudit-canonical-failure-${runId}`)
    const validation = validateCanonicalSubmission(submission)
    assert(validation.ok, 'CANONICAL_FAILURE_FIXTURE_INVALID')
    const forcedId = idempotencyId(user.uid, submission)
    await firestore.collection(idempotencyCollection).doc(forcedId).set({
      payloadHash: validation.payloadHash,
      syntheticForcedFailure: true,
    })
    const result = await post(legacyBody(submission), user.token)
    const after = await counts(user.uid)
    const publicKeys = Object.keys(result.body).sort()
    assert(result.status === 200 && after.legacy === 1 && after.canonical === 0, 'CANONICAL_FAILURE_COUNTS_FAILED')
    assert(!publicKeys.includes('canonical'), 'CANONICAL_FAILURE_PUBLIC_CONTRACT_EXPANDED')
    results.push({
      probe: 'LEGACY_SUCCESS_CANONICAL_INTERNAL_FAILURE',
      httpStatus: result.status,
      publicKeys,
      reconciliationState: 'LEGACY_ONLY',
      operatorReviewRequired: true,
      destructiveRollbackObserved: false,
      ...after,
      pass: true,
    })
  }

  const candidateOnly = await candidateOnlyCount()
  assert(candidateOnly === 0, 'CANDIDATE_ONLY_OBSERVED')
  console.log(JSON.stringify({
    suite: 'STEP_2F_INDEPENDENT_REAUDIT_ENABLED',
    projectId,
    dataClass: 'SYNTHETIC_ONLY',
    canonicalGateExplicitlyEnabled: true,
    results,
    candidateOnlyObserved: candidateOnly,
    pass: results.every(result => result.pass) && candidateOnly === 0,
  }, null, 2))
} finally {
  const batch = firestore.batch()
  for (const uid of users) {
    const [canonicalDocs, checkins] = await Promise.all([
      firestore.collection(canonicalCollection).where('authenticatedActorId', '==', uid).get(),
      firestore.collection('checkins').where('userId', '==', uid).get(),
    ])
    canonicalDocs.docs.forEach(doc => batch.delete(doc.ref))
    checkins.docs.forEach(doc => batch.delete(doc.ref))
    batch.delete(firestore.doc(`users/${uid}/consents/v1`))
    batch.delete(firestore.doc(`users/${uid}`))
  }
  idempotencyIds.forEach(id => batch.delete(firestore.collection(idempotencyCollection).doc(id)))
  await batch.commit()
  await Promise.all(users.map(uid => auth.deleteUser(uid).catch(() => undefined)))
  await deleteApp(getApps()[0])
}
