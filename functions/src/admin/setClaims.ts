import * as admin from 'firebase-admin';

/**
 * A-03: Manual Claim Assignment Script
 * Usage: node lib/admin/setClaims.js <uid> <role>
 */

if (!admin.apps.length) {
  // Respect the active emulator environment or default to production
  const projectId = process.env.GCLOUD_PROJECT || process.env.FIREBASE_CONFIG ? JSON.parse(process.env.FIREBASE_CONFIG || '{}').projectId : 'team-chiu-os';
  
  admin.initializeApp({
    projectId: projectId
  });
}

const uid = process.argv[2];
const role = process.argv[3];

if (!uid || !role) {
  console.log('Usage: node lib/admin/setClaims.js <uid> <staff|trainer|null>');
  process.exit(1);
}

async function setRole() {
  try {
    const claims = role === 'null' ? null : { role };
    await admin.auth().setCustomUserClaims(uid, claims);
    console.log('Successfully updated role claims for the requested account.');
    
    // Verification check
    const user = await admin.auth().getUser(uid);
    console.log('Role claim verification completed.', { hasClaims: Boolean(user.customClaims) });
  } catch (error) {
    console.error('Error setting claims:', error);
  }
}

setRole();
