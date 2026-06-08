import { onRequest } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';
import { FieldValue } from 'firebase-admin/firestore';
import express from 'express';
import cors from 'cors';

admin.initializeApp();
const db = admin.firestore();

type TrustedRole = 'staff' | 'trainer' | 'admin';

interface RequesterProfile {
  uid: string;
  role: TrustedRole | null;
  status: string | null;
  productionIds: string[];
}

interface ActorHealthSummary {
  injury_count: number;
  active_care_plan: boolean;
  active_care_plan_count: number;
  baseline_complete: boolean;
  health_event_count: number;
  rehab_phase?: string;
  last_treatment_at?: string;
  last_health_event_at?: string;
  risk_areas: string[];
  care_status: 'baseline' | 'active-care' | 'rehab' | 'history-watch';
}

function toStringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

function toRecordList(value: unknown): FirebaseFirestore.DocumentData[] {
  return Array.isArray(value) ? value.filter((item) => item && typeof item === 'object') as FirebaseFirestore.DocumentData[] : [];
}

function summarizeHealthRecord(data?: FirebaseFirestore.DocumentData | null): ActorHealthSummary {
  const baseline = data?.baseline && typeof data.baseline === 'object'
    ? data.baseline as FirebaseFirestore.DocumentData
    : {};
  const injuryHistory = toRecordList(data?.injuryHistory);
  const carePlans = toRecordList(data?.carePlans);
  const treatmentLog = toRecordList(data?.treatmentLog);
  const rehabProgress = toRecordList(data?.rehabProgress);
  const healthEvents = toRecordList(data?.healthEvents);
  const activeCarePlans = carePlans.filter((plan) => plan.status === 'active');
  const activeInjuries = injuryHistory.filter((injury) => injury.status !== 'resolved');
  const baselineRiskAreas = toStringList(baseline.recurringPainAreas);
  const riskAreas = Array.from(new Set([
    ...baselineRiskAreas,
    ...activeInjuries.map((injury) => typeof injury.area === 'string' ? injury.area : ''),
    ...activeCarePlans.flatMap((plan) => toStringList(plan.focusAreas)),
  ].filter(Boolean))).slice(0, 4);
  const latestRehab = rehabProgress
    .filter((entry) => typeof entry.updatedAt === 'string')
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))[0];
  const latestTreatment = treatmentLog
    .filter((entry) => typeof entry.performedAt === 'string')
    .sort((a, b) => String(b.performedAt).localeCompare(String(a.performedAt)))[0];
  const latestHealthEvent = healthEvents
    .filter((entry) => typeof entry.date === 'string')
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
  const baselineComplete = Boolean(
    baseline.chronicConditions ||
    baseline.medicalHistory ||
    baseline.medications ||
    baseline.allergies ||
    baseline.workLimitations ||
    baselineRiskAreas.length
  );
  const careStatus: ActorHealthSummary['care_status'] = latestRehab
    ? 'rehab'
    : activeCarePlans.length > 0
      ? 'active-care'
      : activeInjuries.length > 0
        ? 'history-watch'
        : 'baseline';

  return {
    injury_count: injuryHistory.length,
    active_care_plan: activeCarePlans.length > 0,
    active_care_plan_count: activeCarePlans.length,
    baseline_complete: baselineComplete,
    health_event_count: healthEvents.length,
    rehab_phase: typeof latestRehab?.phase === 'string' ? latestRehab.phase : undefined,
    last_treatment_at: typeof latestTreatment?.performedAt === 'string' ? latestTreatment.performedAt : undefined,
    last_health_event_at: typeof latestHealthEvent?.date === 'string' ? latestHealthEvent.date : undefined,
    risk_areas: riskAreas,
    care_status: careStatus,
  };
}

async function loadRequesterProfile(uid: string, claimRole: unknown): Promise<RequesterProfile> {
  const snap = await db.doc(`users/${uid}`).get();
  const data = snap.exists ? snap.data() || {} : {};
  const profileRole = data.role;
  const role = profileRole === 'admin' || profileRole === 'trainer' || profileRole === 'staff'
    ? profileRole
    : (claimRole === 'admin' || claimRole === 'trainer' || claimRole === 'staff' ? claimRole : null);

  return {
    uid,
    role,
    status: typeof data.status === 'string' ? data.status : null,
    productionIds: toStringList(data.productionIds),
  };
}

function canUseStaffGateway(profile: RequesterProfile | null) {
  return !!profile &&
    (profile.role === 'staff' || profile.role === 'trainer' || profile.role === 'admin') &&
    (profile.role === 'admin' || profile.status === 'approved');
}

function isNonActorRole(profile: RequesterProfile | null) {
  return profile?.role === 'staff' || profile?.role === 'trainer' || profile?.role === 'admin';
}

function canAccessProduction(profile: RequesterProfile | null, productionId: string) {
  if (!canUseStaffGateway(profile)) return false;
  if (profile?.role === 'admin') return true;
  return profile?.productionIds.includes(productionId) === true;
}

async function canAccessActor(profile: RequesterProfile | null, actorId: string) {
  if (!canUseStaffGateway(profile)) return false;
  if (profile?.role === 'admin') return true;

  const actorSnap = await db.doc(`users/${actorId}`).get();
  if (!actorSnap.exists) return false;

  const actorProductionIds = toStringList(actorSnap.data()?.productionIds);
  return actorProductionIds.some((productionId) => profile?.productionIds.includes(productionId));
}

const app = express();
app.disable('x-powered-by');
app.use(cors({ origin: true }));
app.use(express.json());

app.use((req, res, next) => {
  res.setHeader('x-debug-req-path', req.path);
  res.setHeader('x-debug-req-url', req.url);
  next();
});

app.use((req, _res, next) => {
  if (req.url === '/api') {
    req.url = '/';
  } else if (req.url.startsWith('/api/')) {
    req.url = req.url.slice(4);
  }
  next();
});

// Request ID middleware
app.use((req, res, next) => {
  res.locals.requestId = Math.random().toString(36).substring(2, 15);
  next();
});

// First-account bootstrap: only the first authenticated user can become company admin.
app.post('/auth/bootstrap-admin', async (req, res, next) => {
  const authHeader = req.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new Error('UNAUTHORIZED'));
    return;
  }

  try {
    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await admin.auth().verifyIdToken(token);
    const uid = decodedToken.uid;
    const email = decodedToken.email || null;
    const displayName = decodedToken.name || email || '운영자';

    const userRef = db.doc(`users/${uid}`);
    const bootstrapRef = db.doc('_system/bootstrapAdmin');
    let bootstrapped = false;
    let profile: FirebaseFirestore.DocumentData | null = null;

    await db.runTransaction(async (tx) => {
      const bootstrapSnap = await tx.get(bootstrapRef);
      const existingAdminSnap = await tx.get(
        db.collection('users')
          .where('role', '==', 'admin')
          .where('status', '==', 'approved')
          .limit(1)
      );

      if (bootstrapSnap.exists || !existingAdminSnap.empty) {
        const userSnap = await tx.get(userRef);
        profile = userSnap.exists ? userSnap.data() || null : null;
        return;
      }

      const userSnap = await tx.get(userRef);
      const current = userSnap.exists ? userSnap.data() || {} : {};
      const productionIds = Array.isArray(current.productionIds) ? current.productionIds : [];

      const nextProfile = {
        ...current,
        displayName: current.displayName || displayName,
        email: current.email || email,
        role: 'admin',
        status: 'approved',
        activeProductionId: current.activeProductionId || productionIds[0] || '',
        productionIds,
        updatedAt: FieldValue.serverTimestamp(),
      };

      tx.set(userRef, nextProfile, { merge: true });
      tx.set(bootstrapRef, {
        uid,
        email,
        createdAt: FieldValue.serverTimestamp(),
      });
      bootstrapped = true;
      profile = nextProfile;
    });

    if (!profile) {
      const userSnap = await userRef.get();
      profile = userSnap.exists ? userSnap.data() || null : null;
    }

    res.json({ success: true, bootstrapped, profile });
  } catch (error) {
    console.error('Admin bootstrap failed:', error);
    next(new Error('BOOTSTRAP_ADMIN_FAILED'));
  }
});

// Check if an email is registered in Firebase Auth (unauthenticated)
app.post('/auth/check-email', async (req, res, next) => {
  const { email } = req.body;
  if (!email || typeof email !== 'string') {
    res.status(400).json({ error_code: '400', message: 'Email is required' });
    return;
  }

  try {
    // Query Firebase Auth for the user by email
    await admin.auth().getUserByEmail(email);
    res.json({ exists: true });
  } catch (error: any) {
    if (error.code === 'auth/user-not-found') {
      res.json({ exists: false });
    } else {
      console.error('Error checking email registration status:', error);
      next(error);
    }
  }
});

// Firebase Hosting and Vite proxy both forward "/api/**" to this Express app
// without stripping the prefix, so keep this unauthenticated alias before the
// token verification middleware. Otherwise unknown emails fall through to
// Firebase Auth and surface as auth/invalid-credential.
app.post('/api/auth/check-email', async (req, res, next) => {
  const { email } = req.body;
  if (!email || typeof email !== 'string') {
    res.status(400).json({ error_code: '400', message: 'Email is required' });
    return;
  }

  try {
    await admin.auth().getUserByEmail(email);
    res.json({ exists: true });
  } catch (error: any) {
    if (error.code === 'auth/user-not-found') {
      res.json({ exists: false });
      return;
    }

    console.error('Error checking email registration status:', error);
    next(error);
  }
});

// SSOT: Firebase ID Token Verification Middleware (A-03)
app.use(async (req, res, next) => {


  const authHeader = req.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new Error('UNAUTHORIZED'));
    return;
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    const decodedToken = await admin.auth().verifyIdToken(token);
    res.locals.uid = decodedToken.uid;
    
    const requesterProfile = await loadRequesterProfile(decodedToken.uid, decodedToken.role);
    res.locals.role = requesterProfile.role;
    res.locals.requesterProfile = requesterProfile;
    
    next();
  } catch (error) {
    console.error('Auth Verification Failed:', error);
    next(new Error('UNAUTHORIZED'));
  }
});

// GET /me/window
app.get('/me/window', (req, res) => {
  const calltime = new Date();
  const anchorTime = new Date(calltime);
  anchorTime.setUTCHours(1, 0, 0, 0); // 10:00 KST is 01:00 UTC
  
  const windowStart = new Date(anchorTime.getTime() - 12 * 3600 * 1000);
  const windowEnd = new Date(anchorTime.getTime() + 12 * 3600 * 1000);

  const toKSTISO = (d: Date) => {
    const kst = new Date(d.getTime() + 9 * 3600 * 1000);
    return kst.toISOString().replace('Z', '+09:00');
  };

  res.json({
    window_id: `win_${anchorTime.getTime()}`,
    anchor_at: toKSTISO(anchorTime),
    window_start_at: toKSTISO(windowStart),
    window_end_at: toKSTISO(windowEnd),
    is_active: true
  });
});

// POST /me/checkin
app.post('/me/checkin', async (req, res, next) => {
  try {
    const requesterProfile = res.locals.requesterProfile as RequesterProfile | null;
    if (isNonActorRole(requesterProfile)) {
      const err = new Error('FORBIDDEN');
      (err as any).status = 403;
      next(err);
      return;
    }

    const actorId = res.locals.uid;
    const { window_id, sleep_quality, sleep_duration_bucket, fatigue, soreness, pain, clarity, function_limit, movement_avoidance, tags } = req.body;

    const valid5 = [0, 25, 50, 75, 100];
    const durationMap: Record<string, number> = { LE_4: 25, H5_6: 55, H6_7: 75, GE_8: 95, GE_10: 95 };

    if (!valid5.includes(sleep_quality) || !valid5.includes(fatigue) || !valid5.includes(soreness) || !valid5.includes(pain) || !valid5.includes(clarity)) {
      throw new Error('Invalid 5-zone value');
    }
    
    if (!(sleep_duration_bucket in durationMap)) {
      throw new Error('Invalid duration bucket');
    }

    const durationMapped = durationMap[sleep_duration_bucket];
    const sleep = Math.round(0.65 * sleep_quality + 0.35 * durationMapped);

    let rawRecovery = 0.30 * (100 - fatigue) + 0.25 * (100 - soreness) + 0.25 * (100 - pain) + 0.20 * clarity;
    let recovery = Math.round(rawRecovery);
    
    if (pain >= 40 && function_limit !== undefined) {
      if (!valid5.includes(function_limit)) throw new Error('Invalid function limit');
      const funcPrime = 100 - function_limit;
      recovery = Math.round(0.85 * rawRecovery + 0.15 * funcPrime);
    }
    
    // O-02: Weighted Strain v0.2 (SSOT: 10 + [F/10] + [P/10])
    const strain = 10 + Math.floor(fatigue / 10) + Math.floor(pain / 10);
    const status = recovery < 40 ? 'Focus' : recovery < 70 ? 'Watch' : 'OK';

    const checkinRef = db.doc(`actors/${actorId}/checkins_raw/${window_id}`);
    const windowRef = db.doc(`actors/${actorId}/day_windows/${window_id}`);

    await db.runTransaction(async (t) => {
      const doc = await t.get(checkinRef);
      if (doc.exists) {
        throw new Error('Duplicate checkin for window_id');
      }
      
      const checkinPayload = {
        window_id, sleep_quality, sleep_duration_bucket, fatigue, soreness, pain, clarity, function_limit, movement_avoidance, tags: tags ? tags.slice(0, 8) : [],
        timestamp: FieldValue.serverTimestamp()
      };

      const cleanCheckinPayload = Object.fromEntries(
        Object.entries(checkinPayload).filter(([_, v]) => v !== undefined)
      );

      t.set(checkinRef, cleanCheckinPayload);

      t.set(windowRef, {
        window_id,
        scores: { sleep, recovery, strain },
        status,
        context_sentence: 'Server authoritative computation',
        drivers_top3: ['fatigue', 'soreness'],
        timestamp: FieldValue.serverTimestamp()
      });
    });

    res.json({ success: true, window_id });
  } catch(e: any) {
    next(new Error(e.message || 'Checkin Failed'));
  }
});

// GET /me/today
app.get('/me/today', async (req, res, next) => {
  try {
    const actorId = res.locals.uid;
    const snap = await db.collection(`actors/${actorId}/day_windows`)
      .orderBy('timestamp', 'desc')
      .limit(1)
      .get();
      
    if (snap.empty) {
      res.json({ status: 'OK', strain: 0 });
      return;
    }
    const data = snap.docs[0].data();
    res.json({
      window_id: data.window_id,
      status: data.status,
      scores: data.scores,
      context_sentence: data.context_sentence || '',
      drivers_top3: data.drivers_top3 || [],
      strain_source: 'SYSTEM'
    });
  } catch(e) {
    next(new Error('Internal Server Error'));
  }
});

// GET /me/health-record
app.get('/me/health-record', async (_req, res, next) => {
  try {
    const actorId = res.locals.uid;
    const snap = await db.doc(`actor_health_records/${actorId}`).get();
    const record = snap.exists ? snap.data() || {} : null;
    res.json({
      actor_id: actorId,
      record,
      health_summary: summarizeHealthRecord(record),
    });
  } catch(e) {
    next(new Error('Internal Server Error'));
  }
});

// GET /me/trends - O-01 Real 7-day Window History
app.get('/me/trends', async (req, res, next) => {
  try {
    const actorId = res.locals.uid;
    const snap = await db.collection(`actors/${actorId}/day_windows`)
      .orderBy('timestamp', 'desc')
      .limit(7)
      .get();
      
    // Rule O-01: oldest-to-newest ordering
    const statuses = snap.docs
      .map(doc => doc.data().status as string)
      .reverse();

    res.json({ timeline_list: statuses });
  } catch(e) {
    next(new Error('Internal Server Error'));
  }
});

// POST /me/override
app.post('/me/override', (req, res) => {
  res.json({ success: true, strain: req.body.strain || 10 });
});

// GET /staff/actor/:id/today
app.get('/staff/actor/:id/today', async (req, res, next) => {
  const role = res.locals.role;
  const requesterProfile = res.locals.requesterProfile as RequesterProfile | null;
  if (!requesterProfile || !canUseStaffGateway(requesterProfile)) {
    next(new Error('UNAUTHORIZED'));
    return;
  }
  
  try {
    const actorId = req.params.id;
    if (!(await canAccessActor(requesterProfile, actorId))) {
      const err = new Error('FORBIDDEN');
      (err as any).status = 403;
      next(err);
      return;
    }

    const snap = await db.collection(`actors/${actorId}/day_windows`)
      .orderBy('timestamp', 'desc')
      .limit(1)
      .get();
      
    if (snap.empty) {
      res.json({ actor_code: actorId, status: 'MISSING', scores: null, last_checkin: null });
      return;
    }
    
    const data = snap.docs[0].data();
    const actorSnap = await db.doc(`users/${actorId}`).get();
    const actorProfile = actorSnap.exists ? actorSnap.data() || {} : {};
    const privacySettings = actorProfile.privacySettings || {
      shareDetailedPain: true,
      shareCoachingMessage: true,
    };

    const shareCoachingMessage = privacySettings.shareCoachingMessage !== false;

    const responseDto: any = {
      actor_code: actorId,
      status: data.status,
      scores: data.scores,
      last_checkin: data.timestamp ? new Date(data.timestamp.toMillis()).toISOString() : null,
    };
    
    if (role === 'trainer') {
      responseDto.drivers_top3 = data.drivers_top3 || [];
      responseDto.context_sentence = shareCoachingMessage
        ? (data.context_sentence || '')
        : '비공개 (미공유)';
    }
    
    res.json(responseDto);
  } catch(e) {
    next(new Error('Internal Server Error'));
  }
});

// GET /staff/actor/:id/health-record
app.get('/staff/actor/:id/health-record', async (req, res, next) => {
  const requesterProfile = res.locals.requesterProfile as RequesterProfile | null;
  if (!requesterProfile || !canUseStaffGateway(requesterProfile)) {
    next(new Error('UNAUTHORIZED'));
    return;
  }
  if (requesterProfile.role !== 'admin') {
    const err = new Error('FORBIDDEN');
    (err as any).status = 403;
    next(err);
    return;
  }

  try {
    const actorId = req.params.id;
    if (!(await canAccessActor(requesterProfile, actorId))) {
      const err = new Error('FORBIDDEN');
      (err as any).status = 403;
      next(err);
      return;
    }

    const snap = await db.doc(`actor_health_records/${actorId}`).get();
    const record = snap.exists ? snap.data() || {} : null;
    res.json({
      actor_id: actorId,
      record,
      health_summary: summarizeHealthRecord(record),
    });
  } catch(e) {
    next(new Error('Internal Server Error'));
  }
});

// PUT /staff/actor/:id/health-record
app.put('/staff/actor/:id/health-record', async (req, res, next) => {
  const requesterProfile = res.locals.requesterProfile as RequesterProfile | null;
  if (!requesterProfile || !canUseStaffGateway(requesterProfile)) {
    next(new Error('UNAUTHORIZED'));
    return;
  }
  if (requesterProfile.role !== 'admin') {
    const err = new Error('FORBIDDEN');
    (err as any).status = 403;
    next(err);
    return;
  }

  try {
    const actorId = req.params.id;
    if (!(await canAccessActor(requesterProfile, actorId))) {
      const err = new Error('FORBIDDEN');
      (err as any).status = 403;
      next(err);
      return;
    }

    const actorSnap = await db.doc(`users/${actorId}`).get();
    const actorProductionIds = toStringList(actorSnap.data()?.productionIds);
    const productionIds = toStringList(req.body.productionIds).length > 0
      ? toStringList(req.body.productionIds).filter((productionId) => actorProductionIds.includes(productionId))
      : actorProductionIds;

    const record = {
      actorId,
      productionIds,
      injuryHistory: toRecordList(req.body.injuryHistory).slice(0, 80),
      carePlans: toRecordList(req.body.carePlans).slice(0, 30),
      treatmentLog: toRecordList(req.body.treatmentLog).slice(0, 120),
      rehabProgress: toRecordList(req.body.rehabProgress).slice(0, 40),
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: requesterProfile.uid,
    };

    await db.doc(`actor_health_records/${actorId}`).set(record, { merge: true });

    res.json({
      success: true,
      actor_id: actorId,
      health_summary: summarizeHealthRecord(record),
    });
  } catch(e) {
    next(new Error('Internal Server Error'));
  }
});

// GET /staff/production/:productionId/checkins - Zero-Trust gateway for all actor checkins in production
app.get('/staff/production/:productionId/checkins', async (req, res, next) => {
  const role = res.locals.role;
  const requesterProfile = res.locals.requesterProfile as RequesterProfile | null;
  const productionId = req.params.productionId;

  if (!canUseStaffGateway(requesterProfile)) {
    next(new Error('UNAUTHORIZED'));
    return;
  }

  if (!canAccessProduction(requesterProfile, productionId)) {
    const err = new Error('FORBIDDEN');
    (err as any).status = 403;
    next(err);
    return;
  }

  try {
    const snap = await db.collection('checkins')
      .where('productionId', '==', productionId)
      .orderBy('createdAt', 'desc')
      .limit(150)
      .get();

    const usersSnap = await db.collection('users').get();
    const usersMap = new Map<string, any>();
    usersSnap.docs.forEach((uDoc) => {
      usersMap.set(uDoc.id, uDoc.data());
    });

    const latestByUser = new Map<string, any>();

    snap.docs.forEach((docSnap) => {
      const data = docSnap.data();
      const userId = data.userId;
      if (!userId || latestByUser.has(userId)) return;

      const lastCheckinISO = data.createdAt ? new Date(data.createdAt.toMillis()).toISOString() : null;

      const userProfile = usersMap.get(userId) || {};
      if (userProfile.role !== 'actor') return;

      const privacySettings = userProfile.privacySettings || {
        shareDetailedPain: true,
        shareCoachingMessage: true,
      };

      const shareDetailedPain = privacySettings.shareDetailedPain !== false;
      const shareCoachingMessage = privacySettings.shareCoachingMessage !== false;

      const item: any = {
        actor_id: userId,
        actor_code: `ACT_${userId.slice(0, 6).toUpperCase()}`,
        actor_name: typeof userProfile.displayName === 'string' ? userProfile.displayName : '',
        actor_email: typeof userProfile.email === 'string' ? userProfile.email : '',
        photo_url: typeof userProfile.photoURL === 'string' ? userProfile.photoURL : '',
        status: data.metrics?.status || 'MISSING',
        scores: data.metrics ? {
          sleep: Math.round(data.metrics.subscores?.sleepRecovery ?? data.metrics.labels?.sleep ?? 0),
          recovery: Math.round(data.metrics.readiness ?? 0),
          strain: Math.round(data.metrics.labels?.load ?? 0)
        } : null,
        last_checkin: lastCheckinISO,
        metrics: data.metrics ? {
          readiness: Math.round(data.metrics.readiness ?? 0),
          scene_risk: Math.round(data.metrics.sceneRisk ?? 0),
          scene_strain: Number(data.metrics.sceneStrain ?? 0),
          confidence: Math.round(data.metrics.confidence ?? 0),
          action_level: data.metrics.actionLevel || 'Green',
          subscores: {
            sleep_recovery: Math.round(data.metrics.subscores?.sleepRecovery ?? data.metrics.labels?.sleep ?? 0),
            body_readiness: Math.round(data.metrics.subscores?.bodyReadiness ?? data.metrics.readiness ?? 0),
            mental_readiness: Math.round(data.metrics.subscores?.mentalReadiness ?? data.metrics.readiness ?? 0),
            strain_reserve: Math.round(data.metrics.subscores?.strainReserve ?? 0),
            scene_tolerance: Math.round(data.metrics.subscores?.sceneTolerance ?? data.metrics.readiness ?? 0),
          },
          burden: {
            fatigue: Math.round(data.metrics.burden?.fatigue ?? 0),
            pain: Math.round(data.metrics.burden?.pain ?? 0),
            mental: Math.round(data.metrics.burden?.mental ?? 0),
            illness: Math.round(data.metrics.burden?.illness ?? 0),
            scene: Math.round(data.metrics.burden?.scene ?? 0),
          },
          risk_flags: Array.isArray(data.metrics.riskFlags)
            ? data.metrics.riskFlags.slice(0, 5).map((flag: any) => {
              const isPainRelated = flag.id === 'pain' || flag.id === 'history-linked-pain';
              return {
                id: typeof flag.id === 'string' ? flag.id : 'risk',
                severity: typeof flag.severity === 'string' ? flag.severity : 'medium',
                title: isPainRelated && !shareDetailedPain
                  ? '통증 신호 (비공개)'
                  : typeof flag.titleEn === 'string' ? flag.titleEn : typeof flag.titleKo === 'string' ? flag.titleKo : 'Risk signal',
              };
            })
            : [],
        } : null,
        answers: data.answers ? {
          focus_area: shareDetailedPain ? (data.answers.focusArea || 'General') : '비공개 (미공유)',
          demanding_scene: data.answers.demandingScene || 'Standard',
          pain_type: shareDetailedPain ? (data.answers.painType || 'none') : 'none',
        } : null,
      };

      if (role === 'trainer' || role === 'admin') {
        item.drivers_top3 = data.metrics?.drivers_top3 || [];
        item.context_sentence = shareCoachingMessage
          ? (data.metrics?.context_sentence || '')
          : '비공개 (미공유)';
      }

      latestByUser.set(userId, item);
    });

    const healthSnap = await db.collection('actor_health_records')
      .where('productionIds', 'array-contains', productionId)
      .limit(200)
      .get();

    const healthByActor = new Map<string, ActorHealthSummary>();
    healthSnap.docs.forEach((docSnap) => {
      healthByActor.set(docSnap.id, summarizeHealthRecord(docSnap.data()));
    });

    latestByUser.forEach((item, userId) => {
      item.health_summary = healthByActor.get(userId) ?? summarizeHealthRecord(null);
    });

    res.json(Array.from(latestByUser.values()));
  } catch (e: any) {
    console.error('Failed to get production checkins:', e);
    next(new Error('Internal Server Error'));
  }
});


app.use('*', (req, res, next) => {
  const err = new Error('Not Found');
  (err as any).status = 404;
  next(err);
});

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  let status = 400;
  let errorCode = '400';
  
  if (err.message === 'UNAUTHORIZED') {
    status = 401;
    errorCode = '401';
  } else if (err.status === 403 || err.message === 'FORBIDDEN') {
    status = 403;
    errorCode = '403';
  } else if (err.status === 404 || err.message === 'Not Found') {
    status = 404;
    errorCode = '404';
  }

  res.status(status).json({
    error_code: errorCode,
    message: err.message || 'Bad Request',
    request_id: res.locals.requestId || 'unknown'
  });
});

export const api = onRequest({ region: "asia-northeast3" }, app);
