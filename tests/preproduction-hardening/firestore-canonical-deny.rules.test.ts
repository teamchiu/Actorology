// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- Vitest supplies test globals for this emulator-only synthetic suite.
// @ts-nocheck
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  assertFails,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  deleteDoc,
  doc,
  getDoc,
  setDoc,
  updateDoc,
} from 'firebase/firestore';

const emulatorHost = process.env.FIRESTORE_EMULATOR_HOST;
const [host = '127.0.0.1', portText = '8080'] = (emulatorHost ?? '').split(':');
const projectId = 'demo-actorology-step2i-rules';
const canonicalPath = '__emulator_canonical_daily_checks/synthetic_rule_record';
let testEnvironment: Awaited<ReturnType<typeof initializeTestEnvironment>>;

describe.skipIf(!emulatorHost)('Step 2I Firestore Rules default-deny scenarios', () => {
  beforeAll(async () => {
    testEnvironment = await initializeTestEnvironment({
      projectId,
      firestore: {
        host,
        port: Number(portText),
        rules: readFileSync(resolve('firestore.rules'), 'utf8'),
      },
    });
    await testEnvironment.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      await setDoc(doc(db, canonicalPath), {
        authenticatedActorId: 'synthetic_actor_a',
        verifiedProjectId: 'synthetic_project_a',
        responses: [{ questionId: 'SYNTHETIC_ONLY', value: 1 }],
      });
      await setDoc(doc(db, 'users/synthetic_actor_a'), { role: 'actor', status: 'approved', productionIds: ['synthetic_project_a'] });
      await setDoc(doc(db, 'users/synthetic_actor_b'), { role: 'actor', status: 'approved', productionIds: ['synthetic_project_b'] });
      await setDoc(doc(db, 'users/synthetic_team_chiu'), { role: 'staff', status: 'approved', productionIds: ['synthetic_project_a'] });
      await setDoc(doc(db, 'users/synthetic_production_role'), { role: 'production', status: 'approved', productionIds: ['synthetic_project_a'] });
      await setDoc(doc(db, 'users/synthetic_unknown_role'), { role: 'unknown', status: 'approved', productionIds: ['synthetic_project_a'] });
    });
  });

  afterAll(async () => {
    await testEnvironment.clearFirestore();
    await testEnvironment.cleanup();
  });

  it('RT-01 denies authenticated actor create, update, and delete', async () => {
    const db = testEnvironment.authenticatedContext('synthetic_actor_a').firestore();
    await assertFails(setDoc(doc(db, '__emulator_canonical_daily_checks/client_create'), { synthetic: true }));
    await assertFails(updateDoc(doc(db, canonicalPath), { synthetic: true }));
    await assertFails(deleteDoc(doc(db, canonicalPath)));
  });

  it('RT-02 denies actor direct read of own Canonical document', async () => {
    await assertFails(getDoc(doc(testEnvironment.authenticatedContext('synthetic_actor_a').firestore(), canonicalPath)));
  });

  it('RT-03 denies actor cross-user Canonical read', async () => {
    await assertFails(getDoc(doc(testEnvironment.authenticatedContext('synthetic_actor_b').firestore(), canonicalPath)));
  });

  it('RT-04 denies TEAM CHIU direct Canonical read', async () => {
    await assertFails(getDoc(doc(testEnvironment.authenticatedContext('synthetic_team_chiu').firestore(), canonicalPath)));
  });

  it('RT-05 denies Production-role raw Canonical read', async () => {
    await assertFails(getDoc(doc(testEnvironment.authenticatedContext('synthetic_production_role').firestore(), canonicalPath)));
  });

  it('RT-06 denies unknown-role Canonical read and write', async () => {
    const db = testEnvironment.authenticatedContext('synthetic_unknown_role').firestore();
    await assertFails(getDoc(doc(db, canonicalPath)));
    await assertFails(setDoc(doc(db, '__emulator_canonical_daily_checks/unknown_write'), { synthetic: true }));
  });

  it('RT-07 denies unauthenticated Canonical read and write', async () => {
    const db = testEnvironment.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(db, canonicalPath)));
    await assertFails(setDoc(doc(db, '__emulator_canonical_daily_checks/unauth_write'), { synthetic: true }));
  });
});
