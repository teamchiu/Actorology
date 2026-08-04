import { describe, it, expect, beforeAll } from 'vitest';
import * as admin from 'firebase-admin';

const API_BASE = 'http://127.0.0.1:5001/teamchiu-dev/asia-northeast3/api';

describe('A-03 Staff Custom Claims Probe', () => {
  beforeAll(async () => {
    process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099';
    if (admin.apps.length === 0) {
      admin.initializeApp({ projectId: 'teamchiu-dev' });
    }
  });

  // Helper to simulate a trusted verified token with claims.
  // In a real e2e test, we'd exchange a custom token for an ID token 
  // via the Auth Emulator REST API.
  const getEmulatorIdToken = async (uid: string, claims: unknown) => {
    // 1. Create/Update user with claims
    await admin.auth().deleteUser(uid).catch(() => {});
    await admin.auth().createUser({ uid });
    await admin.auth().setCustomUserClaims(uid, claims);
    
    // 2. Exchange for ID token via Emulator REST API
    // The Auth Emulator has a specific endpoint for this:
    const res = await fetch(`http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=fake-key`, {
      method: 'POST',
      body: JSON.stringify({
        token: await admin.auth().createCustomToken(uid, claims),
        returnSecureToken: true
      })
    });
    const data = await res.json();
    return data.idToken;
  };

  it('ALLOWS role=staff claim -> Layer A (operational) only', async () => {
    const token = await getEmulatorIdToken('staff_actor_p3', { role: 'staff' });
    
    const res = await fetch(`${API_BASE}/staff/actor/any_id/today`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.status).toBeDefined();
    // Privileged fields should NOT be here
    expect(body.drivers_top3).toBeUndefined();
    expect(body.context_sentence).toBeUndefined();
  });

  it('ALLOWS role=trainer claim -> Layer A + Layer B (privileged)', async () => {
    const token = await getEmulatorIdToken('trainer_actor_p3', { role: 'trainer' });
    
    const res = await fetch(`${API_BASE}/staff/actor/any_id/today`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    const body = await res.json();
    expect(res.status).toBe(200);
    // Privileged fields SHOULD be here
    expect(body.drivers_top3).toBeDefined();
    expect(body.context_sentence).toBeDefined();
  });

  it('REJECTS unknown or missing role claim (401)', async () => {
    const token = await getEmulatorIdToken('hacker_actor_p3', { role: 'hacker' });
    
    const res = await fetch(`${API_BASE}/staff/actor/any_id/today`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    expect(res.status).toBe(401);
  });

  it('IGNORES forged x-demo-role header (Proof of Zero-Trust)', async () => {
    // User with NO claim but trying to forge header
    const token = await getEmulatorIdToken('forger_actor_p3', {});
    
    const res = await fetch(`${API_BASE}/staff/actor/any_id/today`, {
      headers: { 
        'Authorization': `Bearer ${token}`,
        'x-demo-role': 'trainer' // Forged header
      }
    });
    // Should fail because the trusted claim is missing
    expect(res.status).toBe(401);
  });
});
