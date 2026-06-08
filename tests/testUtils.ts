// tests/testUtils.ts
export async function getEmulatorIdToken(uid: string, projectId: string = 'team-chiu-os'): Promise<string> {
  const authEmulatorUrl = process.env.VITE_AUTH_EMULATOR_URL || 'http://127.0.0.1:9099';
  
  // Custom API exposed by Auth emulator for creating tokens for arbitrary UIDs
  const url = `${authEmulatorUrl}/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=fake-api-key`;
  
  // 1. Create a custom token (unsigned)
  // We can just use the emulator's undocumented test endpoint or normal REST API.
  // Actually, the easiest way to get an ID token in the emulator without a custom token backend
  // is to use `signInWithPassword` or just construct a JWT that emulator accepts locally.
  // Wait, no. We can use the firebase-admin SDK if it's pointing to the emulator.
  // Let's just mock it using a node-fetch to the emulator's token endpoint? No, emulator accepts unsigned custom tokens?
  // Let's use `firebase-admin` to generate a custom token, then exchange it for an ID token.
  
  const admin = await import('firebase-admin');
  if (!admin.apps.length) {
    // Make sure FIREBASE_AUTH_EMULATOR_HOST is set in vitest environment
    process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099';
    admin.initializeApp({ projectId });
  }

  const customToken = await admin.auth().createCustomToken(uid);
  
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token: customToken,
      returnSecureToken: true
    })
  });
  
  const data = await res.json();
  if (!res.ok) {
    throw new Error(`Failed to exchange custom token: ${JSON.stringify(data)}`);
  }
  return data.idToken;
}
