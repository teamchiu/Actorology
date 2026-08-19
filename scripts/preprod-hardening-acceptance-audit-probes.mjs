import { createRequire } from 'node:module'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { initializeTestEnvironment, assertFails } from '@firebase/rules-unit-testing'
import { doc, setDoc } from 'firebase/firestore'
import { deleteApp, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const { evaluatePreproductionHardeningGate } = require('../functions/lib/writePath/preproductionHardeningGate.js')
const { getCanonicalWriteFeatureGates } = require('../functions/lib/writePath/featureGates.js')
const projectId = 'demo-actorology-step2f'
const runId = Date.now().toString()
const uid = `synthetic_step2i_acceptance_${runId}`
const email = `${uid}@actorology.invalid`
const password = 'Synthetic-Step2I-Audit-Only!'
const results = []
const record = (id, passed, detail) => results.push({ id, status: passed ? 'PASS' : 'FAIL', detail })
const decision = (env, appCheckOutcome = 'VERIFIED') => evaluatePreproductionHardeningGate({
  env, appCheckOutcome, authorityVerified: true, versionMatches: true,
})

record('A_MALFORMED_APP_CHECK_CONFIG', !decision({ ACTOROLOGY_CANONICAL_WRITE_ENABLED: 'true' }, 'CONFIG_MALFORMED').canonicalCandidateEligible, 'canonical candidate 0')
record('B_UNKNOWN_ENVIRONMENT', !decision({ ACTOROLOGY_CANONICAL_WRITE_ENABLED: 'true', ACTOROLOGY_RUNTIME_ENVIRONMENT: 'unknown' }).canonicalCandidateEligible, 'canonical candidate 0')
record('C_NON_APPROVED_PROJECT', !decision({
  ACTOROLOGY_CANONICAL_WRITE_ENABLED: 'true', FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080',
  FUNCTIONS_EMULATOR: 'true', GCLOUD_PROJECT: 'non-demo-project',
}, 'EMULATOR_BYPASS').canonicalCandidateEligible, 'canonical candidate 0')
record('D_BODY_GATE_SPOOF', !getCanonicalWriteFeatureGates({ BODY_CANONICAL_WRITE_ENABLED: 'true' }).canonicalWriteEnabled, 'canonical candidate 0')
record('E_QUERY_HEADER_COOKIE_GATE_SPOOF', !getCanonicalWriteFeatureGates({
  QUERY_CANONICAL_WRITE_ENABLED: 'true', HEADER_CANONICAL_WRITE_ENABLED: 'true', COOKIE_CANONICAL_WRITE_ENABLED: 'true',
}).canonicalWriteEnabled, 'canonical candidate 0')
const production = decision({
  ACTOROLOGY_CANONICAL_WRITE_ENABLED: 'true', ACTOROLOGY_RUNTIME_ENVIRONMENT: 'production',
  GCLOUD_PROJECT: 'client-guessed-production-project',
})
record('G_PRODUCTION_PROJECT_UNRESOLVED',
  !production.canonicalCandidateEligible && !production.productionProjectConfigured &&
  !production.productionPilotEligible && !production.productionCanonicalWriteEligible,
  'production canonical candidate impossible')

const app = initializeApp({ projectId }, `step2i-acceptance-${runId}`)
const auth = getAuth(app)
const firestore = getFirestore(app)
let rulesEnvironment
try {
  await auth.createUser({ uid, email, password })
  await firestore.doc(`users/${uid}`).set({ role: 'actor', status: 'approved', productionIds: ['demo_project_alpha'] })
  await firestore.doc(`users/${uid}/consents/v1`).set({
    accepted: true, acceptedAt: '2026-08-19T00:00:00.000Z',
    consentType: 'daily_check_privacy', consentVersion: 'v1',
  })
  const authResponse = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=synthetic', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  })
  const authBody = await authResponse.json()
  const response = await fetch(`http://127.0.0.1:5001/${projectId}/asia-northeast3/api/me/daily-check`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authBody.idToken}` },
    body: JSON.stringify({
      productionId: 'demo_project_alpha',
      answers: { perceivedRecovery: 0, fatigue: 2, mentalTension: 2, energyLevel: 4, focusArea: 'none', sceneDemand: 2 },
      canonicalSubmission: {
        kind: 'CLIENT_SUBMISSION', contractId: 'ACRDC-001', contractVersion: 'ACRDC-0.1-DRAFT',
        registryVersion: 'AMR-1.0-DRAFT', submissionId: `synthetic_acceptance_${runId}`,
        requestedProjectId: 'demo_project_alpha', productionDayKey: '2026-08-19', questionnaireVersion: 'ASDC-Q-0.1',
        idempotencyKey: `synthetic-acceptance-${runId}`, clientSubmittedAt: '2026-08-19T00:00:00.000Z',
        responses: [{ questionId: 'ASDC-SLP-01', fieldName: 'sleep_duration_min', responseState: 'ANSWERED', value: 480 }],
      },
    }),
  })
  const legacyCount = (await firestore.collection('checkins').where('userId', '==', uid).get()).size
  const canonicalCount = (await firestore.collection('__emulator_canonical_daily_checks').where('authenticatedActorId', '==', uid).get()).size
  record('F_INVALID_LEGACY_VALID_CANONICAL', response.status === 400 && legacyCount === 0 && canonicalCount === 0,
    `status=${response.status};legacy=${legacyCount};canonical=${canonicalCount}`)

  rulesEnvironment = await initializeTestEnvironment({
    projectId,
    firestore: {
      host: '127.0.0.1', port: 8080,
      rules: await readFile(path.join(root, 'firestore.rules'), 'utf8'),
    },
  })
  const client = rulesEnvironment.authenticatedContext(uid, { role: 'actor' }).firestore()
  let denied = false
  try {
    await assertFails(setDoc(doc(client, '__emulator_canonical_daily_checks', `synthetic_${runId}`), { synthetic: true }))
    denied = true
  } catch {
    denied = false
  }
  record('H_CLIENT_DIRECT_CANONICAL_WRITE', denied, denied ? 'DENY' : 'unexpected allow')
} finally {
  if (rulesEnvironment) await rulesEnvironment.cleanup()
  const legacy = await firestore.collection('checkins').where('userId', '==', uid).get().catch(() => null)
  const canonical = await firestore.collection('__emulator_canonical_daily_checks').where('authenticatedActorId', '==', uid).get().catch(() => null)
  const batch = firestore.batch()
  for (const snapshot of [legacy, canonical]) for (const item of snapshot?.docs ?? []) batch.delete(item.ref)
  batch.delete(firestore.doc(`users/${uid}/consents/v1`))
  batch.delete(firestore.doc(`users/${uid}`))
  await batch.commit().catch(() => undefined)
  await auth.deleteUser(uid).catch(() => undefined)
  await deleteApp(app)
}

const output = {
  evidenceId: 'STEP-2I-HARDENING-ACCEPTANCE-INDEPENDENT-NEGATIVE-PROBES',
  version: '1.0.0', date: '2026-08-19', target: projectId,
  syntheticOnly: true, productionAccess: false,
  status: results.every(item => item.status === 'PASS') ? 'PASS' : 'FAIL',
  counts: { passed: results.filter(item => item.status === 'PASS').length, failed: results.filter(item => item.status === 'FAIL').length },
  results,
}
const artifactDir = path.join(root, 'artifacts', 'preproduction-hardening-acceptance-audit')
await mkdir(artifactDir, { recursive: true })
await writeFile(path.join(artifactDir, 'independent-negative-probes.json'), `${JSON.stringify(output, null, 2)}\n`, 'utf8')
console.log(`Step 2I independent negative probes ${output.status} (${output.counts.passed}/8 PASS)`)
if (output.status !== 'PASS') process.exit(1)
