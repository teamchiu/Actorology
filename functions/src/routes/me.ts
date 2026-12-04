import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { FieldValue } from 'firebase-admin/firestore';
import { apiError, db, localDateStr, currentWeekStartKst, isNonActorRole } from '../helpers';
import { assertRateLimit, HEALTH_RECORD_RATE_LIMIT, GROWTH_RATE_LIMIT } from '../rateLimit';
import {
  summarizeHealthRecord,
  isWeeklyGrowthGoal,
  normalizeMissionCompletions,
  loadGrowthMissionHistory,
  isGrowthMissionId,
  pruneGrowthMissionHistory,
} from '../scienceEngine';
import { sanitizeHealthRecordBody, buildSharedHealthRecord, buildAdminHealthRecord } from '../healthRecord';
import type { RequesterProfile, GrowthMissionCompletion, GrowthMissionId, WeeklyGrowthGoal } from '../types';
import { dailyCheckId } from '../dailyCheckIdentity';
import { decideDailyCheckStorage } from '../dailyCheckStorageMode';

import { submitDailyCheck } from '../protocol/dailyCheckService';
import { openCheckinSlots, readDailyCheckConsent, readProtocolCheckinDates, readProtocolToday } from '../protocol/firestoreCheckins';
import { isOperationalDate } from '../protocol/_shared/validation';
import { REQUIRED_SERVICE_CONSENT_VERSION, validateRequiredServiceConsent } from '../serviceConsent';

export const meRouter = Router();

function actorProtocolScope(req: Request, res: Response) {
  const profile: RequesterProfile | null = res.locals.requesterProfile;
  const productionId = req.query.productionId;
  if (profile?.role !== 'actor' || profile.status !== 'approved' || typeof productionId !== 'string' ||
    !productionId || productionId.includes('/') || !profile.productionIds.includes(productionId)) {
    throw apiError('FORBIDDEN', 403);
  }
  return { userId: profile.uid, productionId, date: localDateStr() };
}

meRouter.get('/me/protocol/today', async (req, res, next) => {
  try {
    const scope = actorProtocolScope(req, res);
    const status = await readProtocolToday(scope);
    res.set('Cache-Control', 'no-store').json(status);
  } catch (error) { next(error); }
});

meRouter.get('/me/protocol/checkins', async (req, res, next) => {
  try {
    const scope = actorProtocolScope(req, res);
    const { cursorDate, cursorId } = req.query;
    if ((cursorDate !== undefined || cursorId !== undefined) &&
      (!isOperationalDate(cursorDate) || typeof cursorId !== 'string' || !cursorId || cursorId.includes('/') ||
        cursorId === '.' || cursorId === '..' || cursorId.length > 512)) throw apiError('INVALID_RECORD_CURSOR', 400);
    const cursor = isOperationalDate(cursorDate) && typeof cursorId === 'string' ? { date: cursorDate, id: cursorId } : undefined;
    const history = await readProtocolCheckinDates(scope, cursor);
    res.set('Cache-Control', 'no-store').json(history);
  } catch (error) { next(error); }
});

meRouter.get('/me/protocol/bootstrap', async (req, res, next) => {
  try {
    const profile: RequesterProfile | null = res.locals.requesterProfile;
    const productionId = req.query.productionId ?? profile?.activeProductionId;
    if (profile?.role !== 'actor' || profile.status !== 'approved' || typeof productionId !== 'string' ||
      !productionId || productionId.includes('/') || !profile.productionIds.includes(productionId)) {
      throw apiError('ACTOR_CONTEXT_REVOKED', 403);
    }
    const consent = await readDailyCheckConsent(profile.uid, REQUIRED_SERVICE_CONSENT_VERSION);
    if (res.destroyed) return;
    const consentError = validateRequiredServiceConsent(consent);
    if (consentError) throw apiError(consentError, 403);
    const production = await db().doc(`productions/${productionId}`).get();
    const data = production.data();
    if (data?.status !== 'active') throw apiError('ACTOR_CONTEXT_REVOKED', 403);
    res.set('Cache-Control', 'no-store').json({ uid: profile.uid, productionId, consentVersion: REQUIRED_SERVICE_CONSENT_VERSION,
      operationalDate: localDateStr(), displayName: profile.displayName,
      productionLabel: typeof data.title === 'string' ? data.title.slice(0, 120) : undefined });
  } catch (error) { next(error); }
});

meRouter.get('/me/protocol/checkin-slot', async (req, res, next) => {
  try {
    const scope = actorProtocolScope(req, res);
    if (req.query.date !== scope.date) throw apiError('DAILY_CHECK_DATE_CHANGED', 409);
    const decision = await openCheckinSlots(scope, 'ROLLING_COMPAT', true).readDecision();
    if (decision.kind === 'reject') throw apiError(decision.code, 409);
    res.set('Cache-Control', 'no-store').json({ legacy: decision.kind === 'existing' && !decision.record.questionnaireVersion });
  } catch (error) { next(error); }
});

// GET /me/window
meRouter.get('/me/window', (_req: Request, res: Response) => {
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
    serverDate: localDateStr(),
    window_id: `win_${anchorTime.getTime()}`,
    anchor_at: toKSTISO(anchorTime),
    window_start_at: toKSTISO(windowStart),
    window_end_at: toKSTISO(windowEnd),
    is_active: true
  });
});

// POST /me/checkin
meRouter.post('/me/checkin', (_req: Request, res: Response) => {
  res.status(410).json({ error_code: 'LEGACY_CHECKIN_DISABLED', message: 'Use /me/daily-check.' });
});

// POST /me/daily-check
meRouter.post('/me/daily-check', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await submitDailyCheck({
      actorId: res.locals.uid,
      requesterProfile: res.locals.requesterProfile,
      body: req.body,
      appCheckOutcome: res.locals.appCheckOutcome ?? 'CONFIG_MISSING',
      requestId: res.locals.requestId || 'unknown',
    });
    if ('status' in result) {
      res.status(result.status).json(result.body);
    } else {
      res.json(result.body);
    }
  } catch (error) {
    next(error instanceof Error ? error : new Error('DAILY_CHECK_FAILED'));
  }
});

// GET /me/growth
meRouter.get('/me/growth', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const requesterProfile = res.locals.requesterProfile as RequesterProfile | null;
    if (!requesterProfile || requesterProfile.role !== 'actor' || requesterProfile.status !== 'approved') {
      const err = new Error('FORBIDDEN');
      (err as Error & { status?: number }).status = 403;
      throw err;
    }

    const weekStart = currentWeekStartKst();
    const [snap, missionHistory] = await Promise.all([
      db().doc(`actor_growth/${requesterProfile.uid}`).get(),
      loadGrowthMissionHistory(requesterProfile.uid),
    ]);
    const data = snap.exists ? snap.data() || {} : {};
    const isCurrentWeek = data.weekStart === weekStart;
    res.json({
      weekStart,
      goal: isCurrentWeek && isWeeklyGrowthGoal(data.goal) ? data.goal : null,
      missionCompletions: isCurrentWeek ? normalizeMissionCompletions(data.missionCompletions) : [],
      missionHistory,
    });
  } catch (error) {
    next(error instanceof Error ? error : new Error('GROWTH_LOAD_FAILED'));
  }
});

// PUT /me/growth/goal
meRouter.put('/me/growth/goal', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const requesterProfile = res.locals.requesterProfile as RequesterProfile | null;
    if (!requesterProfile || requesterProfile.role !== 'actor' || requesterProfile.status !== 'approved') {
      const err = new Error('FORBIDDEN');
      (err as Error & { status?: number }).status = 403;
      throw err;
    }
    if (!isWeeklyGrowthGoal(req.body.goal)) throw new Error('INVALID_GROWTH_GOAL');
    await assertRateLimit('growth_actor', requesterProfile.uid, GROWTH_RATE_LIMIT);

    const actorId = requesterProfile.uid;
    const weekStart = currentWeekStartKst();
    const ref = db().doc(`actor_growth/${actorId}`);
    let missionCompletions: GrowthMissionCompletion[] = [];
    await db().runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const data = snap.exists ? snap.data() || {} : {};
      missionCompletions = data.weekStart === weekStart
        ? normalizeMissionCompletions(data.missionCompletions)
        : [];
      tx.set(ref, {
        actorId,
        weekStart,
        goal: req.body.goal,
        missionCompletions,
        updatedAt: FieldValue.serverTimestamp(),
      }, { merge: false });
    });
    const missionHistory = await loadGrowthMissionHistory(actorId);
    res.json({ weekStart, goal: req.body.goal, missionCompletions, missionHistory });
  } catch (error) {
    next(error instanceof Error ? error : new Error('GROWTH_GOAL_SAVE_FAILED'));
  }
});

// POST /me/growth/mission
meRouter.post('/me/growth/mission', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const requesterProfile = res.locals.requesterProfile as RequesterProfile | null;
    if (!requesterProfile || requesterProfile.role !== 'actor' || requesterProfile.status !== 'approved') {
      const err = new Error('FORBIDDEN');
      (err as Error & { status?: number }).status = 403;
      throw err;
    }
    if (!isGrowthMissionId(req.body.missionId)) throw new Error('INVALID_GROWTH_MISSION');
    await assertRateLimit('growth_actor', requesterProfile.uid, GROWTH_RATE_LIMIT);

    const actorId = requesterProfile.uid;
    const weekStart = currentWeekStartKst();
    const today = localDateStr();
    const suppliedProductionId = typeof req.body?.productionId === 'string' ? req.body.productionId.trim() : '';
    const profileSnapshot = suppliedProductionId ? null : await db().doc(`users/${actorId}`).get();
    const activeProductionId = profileSnapshot?.data()?.activeProductionId;
    const productionId = suppliedProductionId ||
      (typeof activeProductionId === 'string' ? activeProductionId : '') ||
      (requesterProfile.productionIds.length === 1 ? requesterProfile.productionIds[0] : '');
    if (!productionId || !requesterProfile.productionIds.includes(productionId)) {
      throw new Error('PRODUCTION_REQUIRED');
    }
    const ref = db().doc(`actor_growth/${actorId}`);
    let response: { weekStart: string; goal: WeeklyGrowthGoal | null; missionCompletions: GrowthMissionCompletion[] } = {
      weekStart,
      goal: null,
      missionCompletions: [],
    };

    await db().runTransaction(async (tx) => {
      // Growth state remains actor-wide, but eligibility belongs to the
      // selected, verified production rather than any same-day submission.
      const scopedCheckinRef = db().doc(`checkins/${dailyCheckId(actorId, productionId, today)}`);
      const legacyCheckinRef = db().doc(`checkins/${actorId}_${today}`);
      const [snap, scopedCheckin, legacyCheckin] = await Promise.all([
        tx.get(ref), tx.get(scopedCheckinRef), tx.get(legacyCheckinRef),
      ]);
      const checkin = decideDailyCheckStorage('ROLLING_COMPAT', true,
        scopedCheckin.data(), legacyCheckin.data(), actorId, productionId, today);
      if (checkin.kind !== 'existing') {
        const err = new Error('GROWTH_CHECKIN_REQUIRED');
        (err as Error & { status?: number }).status = 409;
        throw err;
      }
      const data = snap.exists ? snap.data() || {} : {};
      const goal = data.weekStart === weekStart && isWeeklyGrowthGoal(data.goal) ? data.goal : null;
      const current = data.weekStart === weekStart ? normalizeMissionCompletions(data.missionCompletions) : [];
      const missionCompletions = [
        ...current.filter((item) => item.date !== today),
        { date: today, missionId: req.body.missionId as GrowthMissionId },
      ].slice(-14);
      tx.set(ref, {
        actorId,
        weekStart,
        goal,
        missionCompletions,
        updatedAt: FieldValue.serverTimestamp(),
      }, { merge: false });
      tx.set(ref.collection('events').doc(today), {
        actorId,
        date: today,
        missionId: req.body.missionId as GrowthMissionId,
        goal,
        completedAt: FieldValue.serverTimestamp(),
      }, { merge: false });
      response = { weekStart, goal, missionCompletions };
    });

    await pruneGrowthMissionHistory(actorId);
    const missionHistory = await loadGrowthMissionHistory(actorId);
    res.json({ ...response, missionHistory });
  } catch (error) {
    next(error instanceof Error ? error : new Error('GROWTH_MISSION_SAVE_FAILED'));
  }
});

// GET /me/today
meRouter.get('/me/today', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const actorId = res.locals.uid;
    const snap = await db().collection(`actors/${actorId}/day_windows`)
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
  } catch {
    next(new Error('Internal Server Error'));
  }
});

// GET /me/health-record
meRouter.get('/me/health-record', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const actorId = res.locals.uid;
    const snap = await db().doc(`actor_health_records/${actorId}`).get();
    const record = snap.exists ? snap.data() || {} : null;
    res.json({
      actor_id: actorId,
      record,
      health_summary: summarizeHealthRecord(record),
    });
  } catch {
    next(new Error('Internal Server Error'));
  }
});

// PUT /me/health-record
meRouter.put('/me/health-record', async (req: Request, res: Response, next: NextFunction) => {
  const requesterProfile = res.locals.requesterProfile as RequesterProfile | null;
  if (!requesterProfile || requesterProfile.role !== 'actor' || requesterProfile.status !== 'approved') {
    const err = new Error('FORBIDDEN');
    (err as Error & { status?: number }).status = 403;
    next(err);
    return;
  }

  try {
    const actorId = requesterProfile.uid;
    await assertRateLimit('health_record_actor', actorId, HEALTH_RECORD_RATE_LIMIT);
    const record = sanitizeHealthRecordBody(
      req.body && typeof req.body === 'object' ? req.body : {},
      actorId,
      requesterProfile.productionIds,
    );
    const privateRecord = {
      ...record,
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: actorId,
    };
    const batch = db().batch();
    batch.set(db().doc(`actor_health_records/${actorId}`), privateRecord, { merge: false });
    batch.set(db().doc(`actor_health_shared_views/${actorId}`), buildSharedHealthRecord(privateRecord), { merge: false });
    batch.set(db().doc(`actor_health_admin_views/${actorId}`), buildAdminHealthRecord(privateRecord), { merge: false });
    await batch.commit();
    res.json({ success: true, actor_id: actorId, health_summary: summarizeHealthRecord(privateRecord) });
  } catch (error) {
    next(error instanceof Error ? error : new Error('HEALTH_RECORD_SAVE_FAILED'));
  }
});

// GET /me/trends
meRouter.get('/me/trends', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const actorId = res.locals.uid;
    const snap = await db().collection(`actors/${actorId}/day_windows`)
      .orderBy('timestamp', 'desc')
      .limit(7)
      .get();
      
    const statuses = snap.docs
      .map(doc => doc.data().status as string)
      .reverse();

    res.json({ timeline_list: statuses });
  } catch {
    next(new Error('Internal Server Error'));
  }
});

// POST /me/override
meRouter.post('/me/override', (req: Request, res: Response) => {
  res.json({ success: true, strain: req.body.strain || 10 });
});

// POST /me/active-production
meRouter.post('/me/active-production', async (req: Request, res: Response, next: NextFunction) => {
  const requesterProfile = res.locals.requesterProfile as RequesterProfile | null;
  const productionId = typeof req.body?.productionId === 'string' ? req.body.productionId.trim() : '';
  if (!requesterProfile || requesterProfile.status !== 'approved') {
    const err = new Error('FORBIDDEN');
    (err as Error & { status?: number }).status = 403;
    next(err);
    return;
  }
  const isTeamChiu = isNonActorRole(requesterProfile);
  const hasProductionAccess = requesterProfile.role === 'admin' || requesterProfile.productionIds.includes(productionId);
  if (!productionId || !hasProductionAccess) {
    const err = new Error('PRODUCTION_ACCESS_DENIED');
    (err as Error & { status?: number }).status = 403;
    next(err);
    return;
  }

  try {
    const productionSnap = await db().doc(`productions/${productionId}`).get();
    if (!productionSnap.exists || productionSnap.data()?.status === 'archived') {
      const err = new Error('PRODUCTION_NOT_FOUND');
      (err as Error & { status?: number }).status = 404;
      next(err);
      return;
    }
    const batch = db().batch();
    batch.update(db().doc(`users/${requesterProfile.uid}`), {
      activeProductionId: productionId,
      updatedAt: FieldValue.serverTimestamp(),
    });
    if (isTeamChiu) {
      const accessRef = db().collection('operational_access_logs').doc();
      batch.set(accessRef, {
        actorUid: requesterProfile.uid,
        actorRole: requesterProfile.role,
        action: 'production.switch',
        productionId,
        requestId: String(res.locals.requestId || ''),
        createdAt: FieldValue.serverTimestamp(),
      });
    }
    await batch.commit();
    res.json({ ok: true, activeProductionId: productionId });
  } catch (error) {
    console.error('Failed to update active production.');
    next(error as Error);
  }
});
