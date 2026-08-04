import { describe, it, expect, beforeAll } from 'vitest';
import { getEmulatorIdToken } from './testUtils';
import * as admin from 'firebase-admin';

const BASE_URL = 'http://127.0.0.1:5001/team-chiu-os/asia-northeast3/api';

describe('Team Chiu OS Backend Contract Tests', () => {
  let actorToken: string;
  let staffToken: string;

  beforeAll(async () => {
    process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099';
    if (!admin.apps.length) admin.initializeApp({ projectId: 'team-chiu-os' });
    try { await admin.auth().getUser('staff123'); } catch { await admin.auth().createUser({ uid: 'staff123' }); }
    try { await admin.auth().getUser('actor123'); } catch { await admin.auth().createUser({ uid: 'actor123' }); }

    // Generate valid tokens from the emulator
    actorToken = await getEmulatorIdToken('actor123');
    
    // Create staff token and set Custom Claims via Admin SDK
    await admin.auth().setCustomUserClaims('staff123', { role: 'staff' });
    staffToken = await getEmulatorIdToken('staff123');

    // Seed Firestore users
    const db = admin.firestore();
    await db.doc('users/actor123').set({
      displayName: 'Test Actor',
      role: 'actor',
      status: 'approved',
      productionIds: ['DEFAULT_PROD'],
      activeProductionId: 'DEFAULT_PROD',
      privacySettings: {
        shareDetailedPain: false,
        shareCoachingMessage: false
      }
    });
    await db.doc('users/staff123').set({
      displayName: 'Test Staff',
      role: 'staff',
      status: 'approved',
      productionIds: ['DEFAULT_PROD'],
      activeProductionId: 'DEFAULT_PROD'
    });
  });

  describe('Authentication Enforcement', () => {
    it('should reject requests without authorization header', async () => {
      const res = await fetch(`${BASE_URL}/me/window`);
      expect(res.status).toBe(401);
      const data = await res.json();
      expect(data.error_code).toBe('401');
      expect(data.message).toBe('UNAUTHORIZED');
    });

    it('should reject requests with legacy x-demo-uid header only', async () => {
      const res = await fetch(`${BASE_URL}/me/window`, {
        headers: { 'x-demo-uid': 'actor123' }
      });
      expect(res.status).toBe(401);
    });
  });

  describe('Actor API: /me/window & /me/checkin', () => {
    let windowId: string;

    it('should fetch the daily window for the actor', async () => {
      const res = await fetch(`${BASE_URL}/me/window`, {
        headers: {
          'Authorization': `Bearer ${actorToken}`
        }
      });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.window_id).toBeDefined();
      expect(data.is_active).toBe(true);
      windowId = data.window_id;
    });

    it('should reject checkin with invalid DTO fields', async () => {
      const res = await fetch(`${BASE_URL}/me/checkin`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${actorToken}`
        },
        body: JSON.stringify({
          window_id: windowId,
          mood: 'OK' // Invalid payload
        })
      });
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.message).toBe('Invalid 5-zone value');
    });

    it('should process checkin with correct DTO fields', async () => {
      const res = await fetch(`${BASE_URL}/me/checkin`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${actorToken}`
        },
        body: JSON.stringify({
          window_id: windowId,
          sleep_quality: 75,
          sleep_duration_bucket: 'GE_8',
          fatigue: 25,
          soreness: 0,
          pain: 0,
          clarity: 100
        })
      });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.success).toBe(true);
    });
  });

  describe('Staff API Enforcement', () => {
    it('should allow fetching actor data with staff claims', async () => {
      const res = await fetch(`${BASE_URL}/staff/actor/actor123/today`, {
        headers: {
          'Authorization': `Bearer ${staffToken}`
        }
      });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.actor_code).toBe('actor123');
      expect(data.status).toBeDefined();
      expect(data.scores).toBeDefined();
    });

    it('should reject fetching actor data if the requested token lacks staff claims', async () => {
      const res = await fetch(`${BASE_URL}/staff/actor/actor123/today`, {
        headers: {
          'Authorization': `Bearer ${actorToken}`
        }
      });
      expect(res.status).toBe(401);
      const data = await res.json();
      expect(data.message).toBe('UNAUTHORIZED');
    });

    it('should allow fetching production checkins with staff claims', async () => {
      const res = await fetch(`${BASE_URL}/staff/production/DEFAULT_PROD/checkins`, {
        headers: {
          'Authorization': `Bearer ${staffToken}`
        }
      });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(Array.isArray(data)).toBe(true);
    });

    it('should reject fetching production checkins if the requested token lacks staff claims', async () => {
      const res = await fetch(`${BASE_URL}/staff/production/DEFAULT_PROD/checkins`, {
        headers: {
          'Authorization': `Bearer ${actorToken}`
        }
      });
      expect(res.status).toBe(401);
      const data = await res.json();
      expect(data.message).toBe('UNAUTHORIZED');
    });

    it('should mask detailed focus area and coaching message on production checkins for opted-out actors', async () => {
      // Create a checkin for actor123 in Firestore DEFAULT_PROD
      const db = admin.firestore();
      const checkinDate = new Date().toISOString().split('T')[0];
      const docId = `actor123_${checkinDate}`;
      await db.collection('checkins').doc(docId).set({
        userId: 'actor123',
        date: checkinDate,
        productionId: 'DEFAULT_PROD',
        answers: {
          focusArea: '오른쪽 무릎',
          demandingScene: 'Stunt chase',
          painType: 'sharp'
        },
        metrics: {
          readiness: 45,
          sceneRisk: 80,
          sceneStrain: 15,
          confidence: 90,
          actionLevel: 'Red',
          status: 'Focus',
          context_sentence: 'Sharp pain alert - should adjust load',
          riskFlags: [
            { id: 'pain', severity: 'high', titleEn: 'Sharp pain watch' }
          ]
        },
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      });

      // Get checkins as staff
      const res = await fetch(`${BASE_URL}/staff/production/DEFAULT_PROD/checkins`, {
        headers: {
          'Authorization': `Bearer ${staffToken}`
        }
      });
      expect(res.status).toBe(200);
      const data = await res.json();

      const actorCheckin = data.find((item: unknown) => item.actor_id === 'actor123');
      expect(actorCheckin).toBeDefined();

      // Detailed pain area should be masked to "비공개 (미공유)"
      expect(actorCheckin.answers.focus_area).toBe('비공개 (미공유)');
      expect(actorCheckin.answers.pain_type).toBe('none');

      // Pain related risk flag title should be masked
      const painFlag = actorCheckin.metrics.risk_flags.find((f: unknown) => f.id === 'pain');
      expect(painFlag).toBeDefined();
      expect(painFlag.title).toBe('통증 신호 (비공개)');

      // Coaching message / context sentence should be masked to "비공개 (미공유)"
      expect(actorCheckin.context_sentence).toBe('비공개 (미공유)');
    });
  });
});
