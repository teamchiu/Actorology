import { applicationDefault, deleteApp, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

const projectId = 'demo-actorology-step2f'
const uid = `synthetic_audit_order_${Date.now()}`
const email = `${uid}@actorology.invalid`
const password = 'Synthetic-Audit-Only!'
const canonicalCollection = '__emulator_canonical_daily_checks'
const idempotencyCollection = '__emulator_canonical_idempotency'

if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST ||
    process.env.GCLOUD_PROJECT !== projectId) {
  throw new Error('EMULATOR_ONLY_GUARD_FAILED')
}

if (!getApps().length) initializeApp({ credential: applicationDefault(), projectId })
const firestore = getFirestore()
const auth = getAuth()

try {
  await auth.createUser({ uid, email, password })
  await firestore.doc(`users/${uid}`).set({
    role: 'actor',
    status: 'approved',
    productionIds: ['demo_project_alpha'],
  })
  await firestore.doc(`users/${uid}/consents/v1`).set({
    accepted: true,
    acceptedAt: '2026-08-12T00:00:00.000Z',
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

  const canonical = {
    kind: 'CLIENT_SUBMISSION',
    contractId: 'ACRDC-001',
    contractVersion: 'ACRDC-0.1-DRAFT',
    registryVersion: 'AMR-1.0-DRAFT',
    submissionId: 'synthetic_audit_order_001',
    requestedProjectId: 'demo_project_alpha',
    productionDayKey: '2026-08-12',
    questionnaireVersion: 'ASDC-Q-0.1',
    idempotencyKey: `synthetic-audit-order-${Date.now()}`,
    clientSubmittedAt: '2026-08-12T00:00:00.000Z',
    responses: [{
      questionId: 'ASDC-SLP-01',
      fieldName: 'sleep_duration_min',
      responseState: 'ANSWERED',
      value: 480,
    }],
  }
  const invalidLegacyBody = {
    productionId: 'demo_project_alpha',
    answers: {
      perceivedRecovery: 0,
      fatigue: 2,
      mentalTension: 2,
      energyLevel: 4,
      focusArea: 'none',
      sceneDemand: 2,
    },
    canonicalSubmission: canonical,
  }

  const before = (await firestore.collection(canonicalCollection).where('authenticatedActorId', '==', uid).get()).size
  const response = await fetch(`http://127.0.0.1:5001/${projectId}/asia-northeast3/api/me/daily-check`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authBody.idToken}`,
    },
    body: JSON.stringify(invalidLegacyBody),
  })
  const responseBody = await response.json()
  const after = (await firestore.collection(canonicalCollection).where('authenticatedActorId', '==', uid).get()).size
  const legacyCount = (await firestore.collection('checkins').where('userId', '==', uid).get()).size
  console.log(JSON.stringify({
    probe: 'VALID_CANONICAL_WITH_INVALID_LEGACY',
    projectId,
    emulatorHostsConfigured: true,
    canonicalGateExplicitlyEnabledForProbe: process.env.ACTOROLOGY_CANONICAL_WRITE_ENABLED === 'true',
    httpStatus: response.status,
    errorCode: responseBody.error_code ?? null,
    canonicalRecordsBefore: before,
    canonicalRecordsAfter: after,
    legacyRecordsAfter: legacyCount,
    endpointOrderingPreserved: response.status >= 400 && after === before,
  }, null, 2))
} finally {
  const canonical = await firestore.collection(canonicalCollection).where('authenticatedActorId', '==', uid).get()
  const idempotency = await firestore.collection(idempotencyCollection).get()
  const batch = firestore.batch()
  canonical.docs.forEach(doc => batch.delete(doc.ref))
  idempotency.docs.filter(doc => doc.data().authenticatedActorId === uid).forEach(doc => batch.delete(doc.ref))
  batch.delete(firestore.doc(`users/${uid}/consents/v1`))
  batch.delete(firestore.doc(`users/${uid}`))
  await batch.commit()
  await auth.deleteUser(uid).catch(() => undefined)
  await deleteApp(getApps()[0])
}
