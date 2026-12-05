import { applicationDefault, deleteApp, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

const projectId = 'demo-actorology-step2f'
const uid = `synthetic_reaudit_gate_off_${Date.now()}`
const email = `${uid}@actorology.invalid`
const password = 'Synthetic-Reaudit-Only!'
const canonicalCollection = '__emulator_canonical_daily_checks'

if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST ||
    process.env.GCLOUD_PROJECT !== projectId || process.env.ACTOROLOGY_CANONICAL_WRITE_ENABLED === 'true') {
  throw new Error('REAUDIT_GATE_OFF_EMULATOR_ONLY_GUARD_FAILED')
}

if (!getApps().length) initializeApp({ credential: applicationDefault(), projectId })
const firestore = getFirestore()
const auth = getAuth()

try {
  await auth.createUser({ uid, email, password })
  await firestore.doc(`users/${uid}`).set({ role: 'actor', status: 'approved', productionIds: ['demo_project_alpha'] })
  await firestore.doc(`users/${uid}/consents/v1`).set({
    accepted: true,
    acceptedAt: '2026-08-19T00:00:00.000Z',
    consentType: 'daily_check_privacy',
    consentVersion: 'v1',
  })
  const authResponse = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=synthetic', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  })
  const authBody = await authResponse.json()
  if (!authBody.idToken) throw new Error(`SYNTHETIC_AUTH_FAILED:${authResponse.status}`)

  const requestBody = {
    productionId: 'demo_project_alpha',
    canonicalWriteEnabled: true,
    productionCanonicalWriteEnabled: true,
    answers: { perceivedRecovery: 4, fatigue: 2, mentalTension: 2, energyLevel: 4, focusArea: 'none', sceneDemand: 2 },
    canonicalSubmission: {
      kind: 'CLIENT_SUBMISSION',
      contractId: 'ACRDC-001',
      contractVersion: 'ACRDC-0.1-DRAFT',
      registryVersion: 'AMR-1.0-DRAFT',
      submissionId: `synthetic_reaudit_gate_off_${Date.now()}`,
      requestedProjectId: 'demo_project_alpha',
      productionDayKey: '2026-08-19',
      questionnaireVersion: 'ASDC-Q-0.1',
      idempotencyKey: `reaudit-gate-off-${Date.now()}`,
      clientSubmittedAt: '2026-08-19T00:00:00.000Z',
      responses: [{ questionId: 'ASDC-SLP-01', fieldName: 'sleep_duration_min', responseState: 'ANSWERED', value: 480 }],
    },
  }
  const response = await fetch(`http://127.0.0.1:5001/${projectId}/asia-northeast3/api/me/daily-check?canonicalWriteEnabled=true`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authBody.idToken}`,
      'X-Canonical-Write-Enabled': 'true',
      Cookie: 'canonicalWriteEnabled=true; productionCanonicalWriteEnabled=true',
    },
    body: JSON.stringify(requestBody),
  })
  const responseBody = await response.json()
  const [legacy, canonical] = await Promise.all([
    firestore.collection('checkins').where('userId', '==', uid).get(),
    firestore.collection(canonicalCollection).where('authenticatedActorId', '==', uid).get(),
  ])
  const publicKeys = Object.keys(responseBody).sort()
  const pass = response.status === 200 && legacy.size === 1 && canonical.size === 0 && !publicKeys.includes('canonical')
  if (!pass) throw new Error('GATE_OFF_INDEPENDENT_PROBE_FAILED')
  console.log(JSON.stringify({
    suite: 'STEP_2F_INDEPENDENT_REAUDIT_GATE_OFF',
    projectId,
    dataClass: 'SYNTHETIC_ONLY',
    canonicalGateServerState: false,
    attemptedClientActivationChannels: ['request body', 'query', 'HTTP header', 'cookie'],
    httpStatus: response.status,
    publicKeys,
    legacy: legacy.size,
    canonical: canonical.size,
    clientActivationSucceeded: false,
    pass,
  }, null, 2))
} finally {
  const batch = firestore.batch()
  const [canonicalDocs, checkins] = await Promise.all([
    firestore.collection(canonicalCollection).where('authenticatedActorId', '==', uid).get(),
    firestore.collection('checkins').where('userId', '==', uid).get(),
  ])
  canonicalDocs.docs.forEach(doc => batch.delete(doc.ref))
  checkins.docs.forEach(doc => batch.delete(doc.ref))
  batch.delete(firestore.doc(`users/${uid}/consents/v1`))
  batch.delete(firestore.doc(`users/${uid}`))
  await batch.commit()
  await auth.deleteUser(uid).catch(() => undefined)
  await deleteApp(getApps()[0])
}
