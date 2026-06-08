import { describe, it, expect, beforeAll } from 'vitest';
import * as admin from 'firebase-admin';

const API_BASE = 'http://127.0.0.1:5001/teamchiu-dev/asia-northeast3/api';

describe('Operational Expansion Probe (O-01 & O-02)', () => {
  let idToken: string;
  const testUid = 'ops_probe_actor';

  beforeAll(async () => {
    process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099';
    if (admin.apps.length === 0) {
      admin.initializeApp({ projectId: 'teamchiu-dev' });
    }
    
    // Create persistent user for the session
    await admin.auth().deleteUser(testUid).catch(() => {});
    await admin.auth().createUser({ uid: testUid });
    
    // Exchange for ID token via Emulator REST API
    const res = await fetch(`http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=fake-key`, {
      method: 'POST',
      body: JSON.stringify({
        token: await admin.auth().createCustomToken(testUid),
        returnSecureToken: true
      })
    });
    const data = await res.json();
    idToken = data.idToken;
  });

  it('O-02: POST /me/checkin computes and stores weighted strain', async () => {
    const window_id = `win_o02_${Date.now()}`;
    const res = await fetch(`${API_BASE}/me/checkin`, {
      method: 'POST',
      headers: { 
        'Authorization': `Bearer ${idToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        window_id,
        sleep_quality: 75,
        sleep_duration_bucket: 'H7_8',
        fatigue: 50, // -> +5 strain
        soreness: 25,
        pain: 20,    // -> +2 strain
        clarity: 75
      })
    });
    
    expect(res.status).toBe(200);
    
    // Verify in Firestore
    const doc = await admin.firestore().doc(`actors/${testUid}/day_windows/${window_id}`).get();
    const data = doc.data();
    // Strain SSOT: 10 (base) + 5 (fatigue/10) + 2 (pain/10) = 17
    expect(data?.scores.strain).toBe(17);
  });

  it('O-01: GET /me/trends returns status list in oldest-to-newest order', async () => {
    // We already have 1 from the previous test. Add 2 more.
    const createEntry = async (id: string, status: string, ts: number) => {
      await admin.firestore().doc(`actors/${testUid}/day_windows/${id}`).set({
        window_id: id,
        status,
        timestamp: admin.firestore.Timestamp.fromMillis(ts),
        scores: { strain: 10 }
      });
    };

    const now = Date.now();
    await createEntry('win_1', 'OK', now - 3000);
    await createEntry('win_2', 'Watch', now - 2000);
    await createEntry('win_3', 'Focus', now - 1000);

    const res = await fetch(`${API_BASE}/me/trends`, {
      headers: { 'Authorization': `Bearer ${idToken}` }
    });
    
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(Array.isArray(body.timeline_list)).toBe(true);
    
    // Should return exactly 7 (or all if < 7) in oldest-to-newest
    // We expect the last 3 items to be [..., 'OK', 'Watch', 'Focus']
    const last3 = body.timeline_list.slice(-3);
    expect(last3).toEqual(['OK', 'Watch', 'Focus']);
  });
});
