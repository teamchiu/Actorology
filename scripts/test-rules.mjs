import { initializeApp as initAdminApp } from 'firebase-admin/app';
import { getFirestore as getAdminFirestore } from 'firebase-admin/firestore';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import { initializeApp as initClientApp } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator, doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { getAuth, connectAuthEmulator, signInWithCustomToken, signOut } from 'firebase/auth';
import { connectStorageEmulator, getBytes, getStorage, ref, uploadBytes } from 'firebase/storage';

const PROJECT_ID = 'team-chiu-os';
const FIRESTORE_PORT = Number(process.env.FIRESTORE_TEST_PORT || 8080);
const AUTH_PORT = Number(process.env.AUTH_TEST_PORT || 9099);
const STORAGE_PORT = Number(process.env.STORAGE_TEST_PORT || 9199);

// Setup Admin
process.env.FIRESTORE_EMULATOR_HOST = `127.0.0.1:${FIRESTORE_PORT}`;
process.env.FIREBASE_AUTH_EMULATOR_HOST = `127.0.0.1:${AUTH_PORT}`;
const adminApp = initAdminApp({ projectId: PROJECT_ID });
const adminDb = getAdminFirestore(adminApp);
const adminAuth = getAdminAuth(adminApp);

// Setup Client App
const clientApp = initClientApp({
  projectId: PROJECT_ID,
  apiKey: 'fake-api-key',
  storageBucket: `${PROJECT_ID}.appspot.com`,
});
const clientDb = getFirestore(clientApp);
connectFirestoreEmulator(clientDb, '127.0.0.1', FIRESTORE_PORT);
const clientAuth = getAuth(clientApp);
connectAuthEmulator(clientAuth, `http://127.0.0.1:${AUTH_PORT}`);
const clientStorage = getStorage(clientApp);
connectStorageEmulator(clientStorage, '127.0.0.1', STORAGE_PORT);

async function setupData() {
  console.log('Setting up mock data...');
  const batch = adminDb.batch();
  
  const set = (path, data) => {
    batch.set(adminDb.doc(path), data);
  };

  set('users/admin1', { role: 'admin', status: 'approved', productionIds: ['PROD_A'] });
  set('users/actorA', { role: 'actor', status: 'approved', productionIds: ['PROD_A'], activeProductionId: 'PROD_A' });
  set('users/actorB', { role: 'actor', status: 'approved', productionIds: ['PROD_B'], activeProductionId: 'PROD_B' });
  set('users/staff1', { role: 'staff', status: 'approved', productionIds: ['PROD_A'] });

  set('productions/PROD_A', { title: 'Production A', status: 'active' });
  set('productions/PROD_B', { title: 'Production B', status: 'active' });

  set('checkins/checkinA', { userId: 'actorA', productionId: 'PROD_A', date: '2026-06-25' });
  set('checkins/checkinB', { userId: 'actorB', productionId: 'PROD_B', date: '2026-06-25' });

  set('actor_health_records/actorA', { actorId: 'actorA', productionIds: ['PROD_A'] });
  set('actor_health_records/actorB', { actorId: 'actorB', productionIds: ['PROD_B'] });
  set('actor_growth/actorA', { actorId: 'actorA', weekStart: '2026-06-22', goal: 'recovery_choice' });
  set('actor_growth/actorA/events/2026-06-25', { actorId: 'actorA', date: '2026-06-25', missionId: 'hydrate' });

  set('projects/PROD_A/scenes/scene1', { title: 'Scene 1' });
  
  await batch.commit();
}

async function cleanupTestData(paths) {
  await signOut(clientAuth).catch(() => undefined);
  const uniquePaths = [...new Set(paths)];
  const batch = adminDb.batch();
  uniquePaths.forEach((path) => batch.delete(adminDb.doc(path)));
  await batch.commit();
  console.log(`Cleaned ${uniquePaths.length} rule-test documents.`);
}

async function request(path, uid) {
  if (uid) {
    const customToken = await adminAuth.createCustomToken(uid);
    await signInWithCustomToken(clientAuth, customToken);
  } else {
    await signOut(clientAuth);
  }

  try {
    await getDoc(doc(clientDb, path));
    return 'ALLOWED';
  } catch (err) {
    if (err.code === 'permission-denied') return 'DENIED';
    console.error('Unexpected error:', err);
  }
}

async function listReq(path, uid, whereClause) {
  if (uid) {
    const customToken = await adminAuth.createCustomToken(uid);
    await signInWithCustomToken(clientAuth, customToken);
  } else {
    await signOut(clientAuth);
  }

  try {
    let q = collection(clientDb, path);
    if (whereClause) {
      q = query(q, where(whereClause[0], whereClause[1], whereClause[2]));
    }
    await getDocs(q);
    return 'ALLOWED';
  } catch (err) {
    if (err.code === 'permission-denied') return 'DENIED';
    console.error('Unexpected error:', err);
    return 'ERROR';
  }
}

async function updateReq(path, data, uid) {
  if (uid) {
    const customToken = await adminAuth.createCustomToken(uid);
    await signInWithCustomToken(clientAuth, customToken);
  } else {
    await signOut(clientAuth);
  }

  try {
    await updateDoc(doc(clientDb, path), data);
    return 'ALLOWED';
  } catch (err) {
    if (err.code === 'permission-denied') return 'DENIED';
    console.error('Unexpected error:', err);
    return 'ERROR';
  }
}

async function setReq(path, data, uid) {
  if (uid) {
    const customToken = await adminAuth.createCustomToken(uid);
    await signInWithCustomToken(clientAuth, customToken);
  } else {
    await signOut(clientAuth);
  }

  try {
    await setDoc(doc(clientDb, path), data);
    return 'ALLOWED';
  } catch (err) {
    if (err.code === 'permission-denied') return 'DENIED';
    console.error('Unexpected error:', err);
    return 'ERROR';
  }
}

async function storageReq(path, uid, action = 'read') {
  if (uid) {
    const customToken = await adminAuth.createCustomToken(uid);
    await signInWithCustomToken(clientAuth, customToken);
  } else {
    await signOut(clientAuth);
  }

  try {
    const objectRef = ref(clientStorage, path);
    if (action === 'write') {
      await uploadBytes(objectRef, new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), { contentType: 'image/jpeg' });
    } else {
      await getBytes(objectRef);
    }
    return 'ALLOWED';
  } catch (err) {
    if (err?.code === 'storage/unauthorized' || err?.status_ === 403 || err?.status === 403) return 'DENIED';
    console.error('Unexpected Storage rules error:', err?.code || 'UNKNOWN');
    return 'ERROR';
  }
}

async function runTests() {
  await setupData();
  console.log('\n--- Running Tests ---\n');
  
  let passed = 0;
  let total = 0;

  async function test(name, resultPromise, expected) {
    total++;
    const res = await resultPromise;
    const isPass = res === expected;
    if (isPass) passed++;
    console.log(`[${isPass ? 'PASS' : 'FAIL'}] ${name} (Expected: ${expected}, Got: ${res})`);
  }

  await test("1. actor A can read actor A checkin", request('checkins/checkinA', 'actorA'), 'ALLOWED');
  await test("2. actor A cannot read actor B checkin", request('checkins/checkinB', 'actorA'), 'DENIED');
  await test("3. staff cannot read raw checkins; must use sanitized API", request('checkins/checkinA', 'staff1'), 'DENIED');
  await test("4. staff cannot read checkins from unassigned project", request('checkins/checkinB', 'staff1'), 'DENIED');
  await test("5. staff cannot read actor_health_records by default", request('actor_health_records/actorA', 'staff1'), 'DENIED');
  await test("6. actor can read own actor_health_records", request('actor_health_records/actorA', 'actorA'), 'ALLOWED');
  await test("7. actor cannot read another actor_health_records", request('actor_health_records/actorB', 'actorA'), 'DENIED');
  await test("8. unauth cannot read checkin", request('checkins/checkinA', null), 'DENIED');
  await test("9. root-level scenes read is denied", request('scenes/scene1', 'actorA'), 'DENIED');
  await test("10a. actor A can read PROD_A scene", request('projects/PROD_A/scenes/scene1', 'actorA'), 'ALLOWED');
  await test("10b. actor B cannot read PROD_A scene", request('projects/PROD_A/scenes/scene1', 'actorB'), 'DENIED');
  await test("10c. staff can read assigned production metadata", request('productions/PROD_A', 'staff1'), 'ALLOWED');
  await test("10d. staff cannot read unassigned production metadata", request('productions/PROD_B', 'staff1'), 'DENIED');
  await test("10e. admin can read every production metadata record", request('productions/PROD_B', 'admin1'), 'ALLOWED');
  await test("10f. actor cannot read unassigned production metadata", request('productions/PROD_B', 'actorA'), 'DENIED');

  // New Consent Tests
  await test("11. actor A can read own consent", request('users/actorA/consents/v1', 'actorA'), 'ALLOWED');
  await test("12. staff1 cannot read actor A consent", request('users/actorA/consents/v1', 'staff1'), 'DENIED');
  await test("13. admin can read actor A consent", request('users/actorA/consents/v1', 'admin1'), 'ALLOWED');

  // Update Profile Tests (Stabilization)
  await test("14. actor can update own consentVersion", updateReq('users/actorA', { consentVersion: 'v1' }, 'actorA'), 'ALLOWED');
  await test("15. actor can update own consentAcceptedAt", updateReq('users/actorA', { consentAcceptedAt: '2026-06-25T14:00:00.000Z' }, 'actorA'), 'ALLOWED');
  await test("16. actor cannot update own role", updateReq('users/actorA', { role: 'admin' }, 'actorA'), 'DENIED');
  await test("17. actor cannot update own status", updateReq('users/actorA', { status: 'pending' }, 'actorA'), 'DENIED');
  await test("18. actor cannot update own productionIds", updateReq('users/actorA', { productionIds: ['PROD_X'] }, 'actorA'), 'DENIED');
  await test("19. actor cannot update own activeProductionId", updateReq('users/actorA', { activeProductionId: 'PROD_X' }, 'actorA'), 'DENIED');
  const consentTestId = `v1_${Date.now()}`;
  await test("20. actor can create a schema-valid immutable consent record", setReq(`users/actorA/consents/${consentTestId}`, {
    id: consentTestId, userId: 'actorA', projectId: 'PROD_A', consentType: 'daily_check_privacy',
    consentVersion: 'v1', noticeVersion: 'v1', privacyVersion: 'v1', accepted: true,
    acceptedAt: '2026-06-25T14:00:00.000Z', locale: 'ko', dataScope: 'daily_check_metrics',
    sharingScope: 'staff_operational_production_identified', appVersion: '1.0.0'
  }, 'actorA'), 'ALLOWED');
  await test("20a. actor cannot rewrite accepted consent history", updateReq(`users/actorA/consents/${consentTestId}`, { accepted: false }, 'actorA'), 'DENIED');
  await test("20b. actor cannot create computed checkin data directly", setReq('checkins/actorA_2026-06-26', {
    userId: 'actorA', productionId: 'PROD_A', date: '2026-06-26', metrics: { readiness: 100 }
  }, 'actorA'), 'DENIED');
  await test("20c. actor cannot write a shared health view directly", setReq('actor_health_shared_views/actorA', {
    actorId: 'actorA', productionIds: ['PROD_A'], privateNote: 'must-not-leak'
  }, 'actorA'), 'DENIED');
  await test("20d. admin cannot bypass the API to read raw checkins", request('checkins/checkinA', 'admin1'), 'DENIED');
  await test("20e. admin detailed health views are server-only", request('actor_health_admin_views/actorA', 'admin1'), 'DENIED');
  await test("20f. actor growth state is Functions-only", request('actor_growth/actorA', 'actorA'), 'DENIED');
  await test("20g. actor mission history is Functions-only", request('actor_growth/actorA/events/2026-06-25', 'actorA'), 'DENIED');
  await test("20h. staff cannot read private actor mission history", request('actor_growth/actorA/events/2026-06-25', 'staff1'), 'DENIED');
  await test("20i. actor cannot forge a mission completion", setReq('actor_growth/actorA/events/2026-06-26', {
    actorId: 'actorA', date: '2026-06-26', missionId: 'breathing',
  }, 'actorA'), 'DENIED');

  // Storage avatar isolation: owner-only until a server-mediated delivery path exists.
  await test("20j. actor A can write own avatar", storageReq('profile_photos/actorA/avatar.jpg', 'actorA', 'write'), 'ALLOWED');
  await test("20k. actor A can read own avatar", storageReq('profile_photos/actorA/avatar.jpg', 'actorA'), 'ALLOWED');
  await test("20l. actor B cannot read actor A avatar", storageReq('profile_photos/actorA/avatar.jpg', 'actorB'), 'DENIED');
  await test("20m. unauthenticated user cannot read actor A avatar", storageReq('profile_photos/actorA/avatar.jpg', null), 'DENIED');
  await test("20n. unscoped staff cannot read actor A avatar", storageReq('profile_photos/actorA/avatar.jpg', 'staff1'), 'DENIED');

  // ----- 6. Retired invitations & pending checks -----
  const legacyInvitationId = 'retired_' + Date.now();
  await test("21. unauth cannot get retired invitation", request(`invitations/${legacyInvitationId}`, null), 'DENIED');
  await test("22. unauth cannot list invitations", listReq('invitations', null), 'DENIED');
  await test("23. actor cannot list invitations", listReq('invitations', 'actorA'), 'DENIED');
  await test("24. staff cannot create retired invitations", setReq(`invitations/${legacyInvitationId}`, { projectId: 'PROD_A' }, 'staff1'), 'DENIED');
  await test("25. admin cannot create retired invitations", setReq(`invitations/${legacyInvitationId}`, { projectId: 'PROD_A' }, 'admin1'), 'DENIED');
  const teamChiuRequestUid = `teamChiuRequest_${Date.now()}`;
  const invalidAdminRequestUid = `adminRequest_${Date.now()}`;
  const pendingProfile = {
    id: teamChiuRequestUid,
    displayName: 'TEAM CHIU Request',
    email: 'team-chiu-request@example.com',
    role: 'actor',
    requestedRole: 'staff',
    status: 'pending',
    activeProductionId: 'PROD_A',
    productionIds: ['PROD_A'],
    privacySettings: { shareDetailedPain: false, shareCoachingMessage: false },
    updatedAt: 'now',
  };
  await test("26a. a user can request TEAM CHIU review without receiving staff authority", setReq(`users/${teamChiuRequestUid}`, pendingProfile, teamChiuRequestUid), 'ALLOWED');
  await test("26b. a user cannot request administrator authority", setReq(`users/${invalidAdminRequestUid}`, {
    ...pendingProfile,
    id: invalidAdminRequestUid,
    requestedRole: 'admin',
  }, invalidAdminRequestUid), 'DENIED');

  // 9. pending actor cannot create checkin
  // First, create a pending actor using admin to bypass rules
  const pendingUid1 = 'pendingActor_' + Date.now();
  await adminDb.doc(`users/${pendingUid1}`).set({ role: 'actor', status: 'pending', productionIds: ['PROD_A'] });
  await test("27a. pending actor cannot self-promote to admin", updateReq(`users/${pendingUid1}`, { role: 'admin', status: 'approved' }, pendingUid1), 'DENIED');
  await test("27b. pending actor cannot change production assignment", updateReq(`users/${pendingUid1}`, { productionIds: ['PROD_B'] }, pendingUid1), 'DENIED');
  await test("28. pending actor cannot create checkin", setReq(`checkins/checkin_${pendingUid1}`, { userId: pendingUid1, productionId: 'PROD_A' }, pendingUid1), 'DENIED');

  // 10. Membership and status changes are Functions-only, including assigned staff.
  await test("29. staff cannot bypass the audited API to approve a pending actor", updateReq(`users/${pendingUid1}`, { status: 'approved', updatedAt: 'now' }, 'staff1'), 'DENIED');

  // Create another pending actor in PROD_B
  const pendingUid2 = 'pendingActorB_' + Date.now();
  await adminDb.doc(`users/${pendingUid2}`).set({ role: 'actor', status: 'pending', productionIds: ['PROD_B'] });
  // 11. staff cannot approve pending actor from another project
  await test("30. staff cannot approve pending actor in unassigned project", updateReq(`users/${pendingUid2}`, { status: 'approved', updatedAt: 'now' }, 'staff1'), 'DENIED');

  // 12. staff cannot change actor role to staff/admin
  // Re-create a pending actor for staff to try role escalation
  const pendingUid3 = 'pendingActorA2_' + Date.now();
  await adminDb.doc(`users/${pendingUid3}`).set({ role: 'actor', status: 'pending', productionIds: ['PROD_A'] });
  await test("31. staff cannot change actor role", updateReq(`users/${pendingUid3}`, { status: 'approved', role: 'admin', updatedAt: 'now' }, 'staff1'), 'DENIED');
  await test("32. admin cannot bypass the audited API to change user status", updateReq(`users/${pendingUid3}`, { status: 'approved' }, 'admin1'), 'DENIED');
  await test("33. admin cannot create a production directly", setReq('productions/BYPASS_PROD', { title: 'Bypass' }, 'admin1'), 'DENIED');
  await test("34. admin cannot forge an audit event", setReq('admin_audit_logs/forged', { action: 'forged' }, 'admin1'), 'DENIED');

  await cleanupTestData([
    'users/admin1', 'users/actorA', 'users/actorB', 'users/staff1',
    `users/actorA/consents/${consentTestId}`,
    'checkins/checkinA', 'checkins/checkinB',
    'actor_health_records/actorA', 'actor_health_records/actorB',
    'actor_growth/actorA/events/2026-06-25', 'actor_growth/actorA/events/2026-06-26', 'actor_growth/actorA',
    'projects/PROD_A/scenes/scene1',
    'productions/PROD_A', 'productions/PROD_B',
    'productions/BYPASS_PROD', 'admin_audit_logs/forged',
    `users/${pendingUid1}`, `users/${pendingUid2}`, `users/${pendingUid3}`,
    `users/${teamChiuRequestUid}`, `users/${invalidAdminRequestUid}`,
    `checkins/checkin_${pendingUid1}`,
  ]);

  console.log(`\nResults: ${passed} / ${total} passed`);
  process.exit(passed === total ? 0 : 1);
}

runTests().catch((error) => {
  console.error(error);
  process.exit(1);
});
