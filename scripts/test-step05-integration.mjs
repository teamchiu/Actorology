#!/usr/bin/env node
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const PROJECT_ID = 'team-chiu-os';
const API_URL = `http://127.0.0.1:5001/${PROJECT_ID}/asia-northeast3/api/me/daily-check`;
const productionId = 'SYNTHETIC_STEP05_PROD';
const actors = {
  missing: 'synthetic_step05_missing',
  wrong: 'synthetic_step05_wrong',
  valid: 'synthetic_step05_valid',
  idempotent: 'synthetic_step05_idempotent',
};

function requireLocalEmulators() {
  const hosts = [process.env.FIRESTORE_EMULATOR_HOST, process.env.FIREBASE_AUTH_EMULATOR_HOST];
  if (hosts.some((host) => !host || !/^(127\.0\.0\.1|localhost):\d+$/.test(host))) {
    throw new Error('LOCAL_EMULATORS_REQUIRED');
  }
  if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+\//.test(API_URL)) {
    throw new Error('LOCAL_FUNCTIONS_URL_REQUIRED');
  }
}

requireLocalEmulators();
const app = initializeApp({ projectId: PROJECT_ID });
const auth = getAuth(app);
const db = getFirestore(app);

async function tokenFor(uid) {
  await auth.createUser({ uid }).catch((error) => {
    if (error.code !== 'auth/uid-already-exists') throw error;
  });
  const customToken = await auth.createCustomToken(uid);
  const response = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=fake-key', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: customToken, returnSecureToken: true }),
  });
  const body = await response.json();
  if (!response.ok || !body.idToken) throw new Error('SYNTHETIC_TOKEN_EXCHANGE_FAILED');
  return body.idToken;
}

async function postDailyCheck(token) {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      productionId,
      answers: {
        perceivedRecovery: 3,
        fatigue: 3,
        mentalTension: 3,
        energyLevel: 3,
        focusArea: 'General',
        sceneDemand: 3,
      },
    }),
  });
  return { response, body: await response.json() };
}

function assert(condition, name, detail = '') {
  if (!condition) throw new Error(`${name}${detail ? `: ${detail}` : ''}`);
  console.log(`[PASS] ${name}`);
}

async function seed() {
  await db.doc(`productions/${productionId}`).set({ title: 'Synthetic Step 0.5', status: 'active' });
  await Promise.all(Object.values(actors).map((uid) => db.doc(`users/${uid}`).set({
    role: 'actor',
    status: 'approved',
    productionIds: [productionId],
    activeProductionId: productionId,
  })));
  await db.doc(`users/${actors.wrong}/consents/v1`).set({
    consentType: 'daily_check_privacy', consentVersion: 'v0', accepted: true, acceptedAt: new Date().toISOString(),
  });
  for (const uid of [actors.valid, actors.idempotent]) {
    await db.doc(`users/${uid}/consents/v1`).set({
      consentType: 'daily_check_privacy', consentVersion: 'v1', accepted: true, acceptedAt: new Date().toISOString(),
    });
  }
}

async function cleanup() {
  const batch = db.batch();
  for (const uid of Object.values(actors)) {
    batch.delete(db.doc(`users/${uid}`));
    batch.delete(db.doc(`users/${uid}/consents/v1`));
    const checkins = await db.collection('checkins').where('userId', '==', uid).get();
    checkins.docs.forEach((snapshot) => batch.delete(snapshot.ref));
  }
  batch.delete(db.doc(`productions/${productionId}`));
  await batch.commit();
  await Promise.all(Object.values(actors).map((uid) => auth.deleteUser(uid).catch(() => undefined)));
}

async function main() {
  await seed();
  const tokens = Object.fromEntries(await Promise.all(Object.entries(actors).map(async ([key, uid]) => [key, await tokenFor(uid)])));

  const missing = await postDailyCheck(tokens.missing);
  assert(missing.response.status === 403 && missing.body.error_code === 'CONSENT_REQUIRED', 'missing consent is rejected');
  assert((await db.collection('checkins').where('userId', '==', actors.missing).get()).empty, 'missing consent creates no checkin');

  const wrong = await postDailyCheck(tokens.wrong);
  assert(wrong.response.status === 403 && wrong.body.error_code === 'CONSENT_VERSION_MISMATCH', 'wrong consent version is rejected');

  const valid = await postDailyCheck(tokens.valid);
  assert(valid.response.ok && valid.body.success === true, 'valid consent is accepted');

  const first = await postDailyCheck(tokens.idempotent);
  const second = await postDailyCheck(tokens.idempotent);
  const idempotentDocs = await db.collection('checkins').where('userId', '==', actors.idempotent).get();
  assert(first.response.ok && second.response.ok && second.body.existing === true, 'duplicate request returns idempotent success');
  assert(idempotentDocs.size === 1, 'duplicate request creates exactly one checkin');
}

main()
  .then(cleanup)
  .catch(async (error) => {
    await cleanup().catch(() => undefined);
    console.error('[FAIL] Step 0.5 local integration:', error.message);
    process.exitCode = 1;
  });
