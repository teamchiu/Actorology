import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';

process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';
process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099';

const app = initializeApp({ projectId: 'team-chiu-os' });
const db = getFirestore(app);

async function setup() {
  console.log("Setting up Pilot Test Data...");
  
  // Create Pilot Project
  await db.doc('projects/pilot_1').set({
    id: 'pilot_1',
    name: 'Actorology Pilot',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    isActive: true,
  });

  const auth = getAuth(app);
  try {
    await auth.createUser({
      uid: 'staff_pilot',
      email: 'staff@pilot.com',
      password: 'password123',
      displayName: 'Pilot Staff'
    });
    console.log("Auth user created");
  } catch (e) {
    if (e.code === 'auth/uid-already-exists') {
      console.log("Auth user already exists");
    } else {
      throw e;
    }
  }

  // Create Staff User Profile
  await db.doc('users/staff_pilot').set({
    id: 'staff_pilot',
    role: 'staff',
    displayName: 'Pilot Staff',
    status: 'approved',
    productionIds: ['pilot_1'],
    activeProductionId: 'pilot_1',
    createdAt: Date.now(),
    updatedAt: Date.now()
  });

  console.log("Setup complete!");
  process.exit(0);
}

setup().catch(console.error);
