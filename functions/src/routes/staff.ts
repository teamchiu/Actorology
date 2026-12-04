import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { FieldValue } from 'firebase-admin/firestore';
import {
  db,
  canUseStaffGateway,
  canAccessActor,
  canAccessActorInProduction,
  canAccessProduction,
  toStringList,
  toRecordList,
  apiError,
  localDateStr,
} from '../helpers';
import { summarizeHealthRecord, buildTrendSummary } from '../scienceEngine';
import { sanitizeHealthRecordBody, buildSharedHealthRecord, buildAdminHealthRecord } from '../healthRecord';
import { auditLogData } from '../middleware';
import type { RequesterProfile, ActorHealthSummary } from '../types';
import { readProtocolSubmissionStatus } from '../protocol/firestoreCheckins';

export const staffRouter = Router();

staffRouter.get('/staff/production/:productionId/submission-status', async (req, res, next) => {
  try {
    const { productionId } = req.params;
    const profile: RequesterProfile | null = res.locals.requesterProfile;
    if (productionId.includes('/') || !(await canAccessProduction(profile, productionId))) throw apiError('FORBIDDEN', 403);
    if (res.destroyed) return;
    const days = req.query.days ?? '1';
    if (days !== '1' && days !== '7' && days !== '28') throw apiError('INVALID_RECORD_RANGE', 400);
    const status = await readProtocolSubmissionStatus(productionId, localDateStr(), Number(days));
    res.set('Cache-Control', 'no-store').json(status);
  } catch (error) { next(error); }
});

// GET /staff/actor/:id/today
staffRouter.get('/staff/actor/:id/today', async (req: Request, res: Response, next: NextFunction) => {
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
      (err as Error & { status?: number }).status = 403;
      next(err);
      return;
    }

    const snap = await db().collection(`actors/${actorId}/day_windows`)
      .orderBy('timestamp', 'desc')
      .limit(1)
      .get();
      
    if (snap.empty) {
      res.json({ actor_code: actorId, status: 'MISSING', scores: null, last_checkin: null });
      return;
    }
    
    const data = snap.docs[0].data();
    const actorSnap = await db().doc(`users/${actorId}`).get();
    const actorProfile = actorSnap.exists ? actorSnap.data() || {} : {};
    const privacySettings = actorProfile.privacySettings || {
      shareDetailedPain: false,
      shareCoachingMessage: false,
    };

    const shareCoachingMessage = privacySettings.shareCoachingMessage !== false;

    const responseDto: Record<string, unknown> = {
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
  } catch {
    next(new Error('Internal Server Error'));
  }
});

// GET /staff/actor/:id/checkins
staffRouter.get('/staff/actor/:id/checkins', async (req: Request, res: Response, next: NextFunction) => {
  const requesterProfile = res.locals.requesterProfile as RequesterProfile | null;
  if (!requesterProfile || !canUseStaffGateway(requesterProfile)) {
    next(new Error('UNAUTHORIZED'));
    return;
  }

  try {
    const actorId = req.params.id;
    const productionId = typeof req.query.productionId === 'string' ? req.query.productionId.trim() : '';
    const limitRaw = Number(req.query.limit ?? req.query.days ?? 28);
    const limit = Number.isFinite(limitRaw) ? Math.max(7, Math.min(90, Math.round(limitRaw))) : 28;

    if (!productionId || !(await canAccessActorInProduction(requesterProfile, actorId, productionId))) {
      const err = new Error('FORBIDDEN');
      (err as Error & { status?: number }).status = 403;
      next(err);
      return;
    }
    const queryRef: FirebaseFirestore.Query = db().collection('checkins')
      .where('userId', '==', actorId)
      .where('productionId', '==', productionId)
      .orderBy('date', 'desc')
      .limit(limit);

    const snap = await queryRef.get();
    const items = snap.docs
      .map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          actor_id: actorId,
          production_id: data.productionId || productionId || null,
          date: data.date || data.metrics?.date || '',
          created_at: data.createdAt ? new Date(data.createdAt.toMillis()).toISOString() : null,
          answers: data.answers || data.metrics?.answers || null,
          metrics: data.metrics || null,
        };
      })
      .filter((item) => item.date && item.metrics)
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));

    res.json({
      actor_id: actorId,
      production_id: productionId,
      count: items.length,
      items,
      policy: {
        actorComparison: false,
        wearableData: false,
        diagnosis: false,
      },
    });
  } catch {
    console.error('Failed to get actor checkin history.');
    next(new Error('Internal Server Error'));
  }
});

// GET /staff/actor/:id/health-record
staffRouter.get('/staff/actor/:id/health-record', async (req: Request, res: Response, next: NextFunction) => {
  const requesterProfile = res.locals.requesterProfile as RequesterProfile | null;
  if (!requesterProfile || !canUseStaffGateway(requesterProfile)) {
    next(new Error('UNAUTHORIZED'));
    return;
  }
  try {
    const actorId = req.params.id;
    const productionId = typeof req.query.productionId === 'string' ? req.query.productionId.trim() : '';
    const allowed = requesterProfile.role === 'admin'
      ? await canAccessActor(requesterProfile, actorId)
      : await canAccessActorInProduction(requesterProfile, actorId, productionId);
    if (!allowed) {
      const err = new Error('FORBIDDEN');
      (err as Error & { status?: number }).status = 403;
      next(err);
      return;
    }

    const viewPath = requesterProfile.role === 'admin'
      ? `actor_health_admin_views/${actorId}`
      : `actor_health_shared_views/${actorId}`;
    const snap = await db().doc(viewPath).get();
    const rawRecord = snap.exists ? snap.data() || {} : null;
    const record = rawRecord && requesterProfile.role !== 'admin'
      ? {
          ...rawRecord,
          productionIds: [productionId],
          healthEvents: toRecordList(rawRecord.healthEvents)
            .filter((event) => event.productionId === productionId),
        }
      : rawRecord;
    res.json({
      actor_id: actorId,
      record,
      health_summary: summarizeHealthRecord(record),
    });
  } catch {
    next(new Error('Internal Server Error'));
  }
});

// PUT /staff/actor/:id/health-record
staffRouter.put('/staff/actor/:id/health-record', async (req: Request, res: Response, next: NextFunction) => {
  const requesterProfile = res.locals.requesterProfile as RequesterProfile | null;
  if (!requesterProfile || !canUseStaffGateway(requesterProfile)) {
    next(new Error('UNAUTHORIZED'));
    return;
  }
  if (requesterProfile.role !== 'admin') {
    const err = new Error('FORBIDDEN');
    (err as Error & { status?: number }).status = 403;
    next(err);
    return;
  }

  try {
    const actorId = req.params.id;
    if (!(await canAccessActor(requesterProfile, actorId))) {
      const err = new Error('FORBIDDEN');
      (err as Error & { status?: number }).status = 403;
      next(err);
      return;
    }

    const actorSnap = await db().doc(`users/${actorId}`).get();
    const actorProductionIds = toStringList(actorSnap.data()?.productionIds);
    const productionIds = toStringList(req.body.productionIds).length > 0
      ? toStringList(req.body.productionIds).filter((productionId) => actorProductionIds.includes(productionId))
      : actorProductionIds;

    const privateRef = db().doc(`actor_health_records/${actorId}`);
    const existingSnap = await privateRef.get();
    const existing = existingSnap.exists ? existingSnap.data() || {} : {};
    const record = {
      ...sanitizeHealthRecordBody({
        ...req.body,
        baseline: existing.baseline || {},
        sharingConsent: existing.sharingConsent || {},
        healthEvents: existing.healthEvents || [],
      }, actorId, productionIds),
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: requesterProfile.uid,
    };

    const batch = db().batch();
    batch.set(privateRef, record, { merge: false });
    batch.set(db().doc(`actor_health_shared_views/${actorId}`), buildSharedHealthRecord(record), { merge: false });
    batch.set(db().doc(`actor_health_admin_views/${actorId}`), buildAdminHealthRecord(record), { merge: false });
    await batch.commit();

    res.json({
      success: true,
      actor_id: actorId,
      health_summary: summarizeHealthRecord(record),
    });
  } catch {
    next(new Error('Internal Server Error'));
  }
});

// GET /staff/roster
staffRouter.get('/staff/roster', async (_req: Request, res: Response, next: NextFunction) => {
  const requesterProfile = res.locals.requesterProfile as RequesterProfile | null;
  if (!canUseStaffGateway(requesterProfile)) {
    next(new Error('UNAUTHORIZED'));
    return;
  }

  try {
    const isAdmin = requesterProfile?.role === 'admin';
    const allowedProductionIds = isAdmin
      ? null
      : Array.from(new Set(requesterProfile?.productionIds || []));

    const productionDocs = isAdmin
      ? (await db().collection('productions').orderBy('createdAt', 'desc').limit(100).get()).docs
      : (await Promise.all(
        (allowedProductionIds || []).map((productionId) => db().doc(`productions/${productionId}`).get())
      )).filter((snapshot) => snapshot.exists);

    const usersById = new Map<string, FirebaseFirestore.DocumentData>();
    if (isAdmin) {
      const usersSnap = await db().collection('users').limit(500).get();
      usersSnap.docs.forEach((snapshot) => usersById.set(snapshot.id, snapshot.data()));
    } else {
      const userSnapshots = await Promise.all(
        (allowedProductionIds || []).map((productionId) => db().collection('users')
          .where('productionIds', 'array-contains', productionId)
          .get())
      );
      userSnapshots.forEach((snapshot) => {
        snapshot.docs.forEach((userDoc) => usersById.set(userDoc.id, userDoc.data()));
      });
    }

    res.json({
      productions: productionDocs.map((snapshot) => {
        const data = snapshot.data() || {};
        return {
          id: snapshot.id,
          title: typeof data.title === 'string' ? data.title : snapshot.id,
          status: typeof data.status === 'string' ? data.status : 'active',
          createdAt: data.createdAt?.toDate?.().toISOString?.() || null,
        };
      }),
      users: Array.from(usersById.entries()).map(([id, data]) => ({
        id,
        displayName: typeof data.displayName === 'string' ? data.displayName : '',
        email: typeof data.email === 'string' ? data.email : '',
        role: typeof data.role === 'string' ? data.role : 'actor',
        requestedRole: data.requestedRole === 'staff' ? 'staff' : 'actor',
        status: typeof data.status === 'string' ? data.status : 'pending',
        activeProductionId: typeof data.activeProductionId === 'string' ? data.activeProductionId : '',
        productionIds: toStringList(data.productionIds),
      })),
    });
  } catch {
    console.error('Failed to load staff roster.');
    next(new Error('Internal Server Error'));
  }
});

// GET /staff/productions
staffRouter.get('/staff/productions', async (_req: Request, res: Response, next: NextFunction) => {
  const requesterProfile = res.locals.requesterProfile as RequesterProfile | null;
  if (!requesterProfile || !canUseStaffGateway(requesterProfile)) {
    next(new Error('UNAUTHORIZED'));
    return;
  }

  try {
    const productionDocs = requesterProfile.role === 'admin'
      ? (await db().collection('productions').orderBy('createdAt', 'desc').limit(100).get()).docs
      : await Promise.all(
        Array.from(new Set(requesterProfile.productionIds))
          .slice(0, 100)
          .map((productionId) => db().doc(`productions/${productionId}`).get()),
      );

    res.json({
      productions: productionDocs
        .filter((snapshot) => snapshot.exists)
        .map((snapshot) => {
          const data = snapshot.data() || {};
          return {
            id: snapshot.id,
            title: typeof data.title === 'string' ? data.title : snapshot.id,
            status: typeof data.status === 'string' ? data.status : 'active',
            createdAt: data.createdAt?.toDate?.().toISOString?.() || null,
          };
        })
        .filter((production) => production.status !== 'archived')
        .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || ''))),
    });
  } catch {
    console.error('Failed to load TEAM CHIU productions.');
    next(new Error('Internal Server Error'));
  }
});

// POST /staff/users/:uid/status
staffRouter.post('/staff/users/:uid/status', async (req: Request, res: Response, next: NextFunction) => {
  const requesterProfile = res.locals.requesterProfile as RequesterProfile | null;
  if (!canUseStaffGateway(requesterProfile)) {
    next(apiError('FORBIDDEN', 403));
    return;
  }

  const targetUid = String(req.params.uid || '').trim();
  const status = req.body?.status === 'approved' || req.body?.status === 'rejected'
    ? req.body.status as 'approved' | 'rejected'
    : null;
  const productionId = typeof req.body?.productionId === 'string'
    ? req.body.productionId.trim()
    : '';
  if (!targetUid || !status) {
    next(apiError('INVALID_USER_STATUS', 400));
    return;
  }
  if (targetUid === requesterProfile?.uid) {
    next(apiError('CANNOT_CHANGE_OWN_STATUS', 403));
    return;
  }

  try {
    const targetRef = db().doc(`users/${targetUid}`);
    const targetSnap = await targetRef.get();
    if (!targetSnap.exists) {
      next(apiError('USER_NOT_FOUND', 404));
      return;
    }

    const target = targetSnap.data() || {};
    const targetRole = typeof target.role === 'string' ? target.role : 'actor';
    const requestedRole = target.requestedRole === 'staff' ? 'staff' : 'actor';
    const currentProductionIds = toStringList(target.productionIds);
    if (targetRole === 'admin') {
      next(apiError('ADMIN_STATUS_REQUIRES_SEPARATE_GOVERNANCE', 403));
      return;
    }

    const isAdmin = requesterProfile?.role === 'admin';
    if (!isAdmin) {
      const sharedProductions = currentProductionIds.filter((id) => requesterProfile?.productionIds.includes(id));
      if (targetRole !== 'actor' || requestedRole !== 'actor' || target.status !== 'pending' || sharedProductions.length === 0) {
        next(apiError('FORBIDDEN', 403));
        return;
      }
      if (productionId && !sharedProductions.includes(productionId)) {
        next(apiError('FORBIDDEN', 403));
        return;
      }
    }
    if (isAdmin && target.status === 'approved' && status === 'rejected' && !(res.locals.authTime && Math.floor(Date.now() / 1000) - res.locals.authTime <= 10 * 60)) {
      next(apiError('REAUTH_REQUIRED', 401));
      return;
    }

    const nextProductionId = productionId || currentProductionIds[0] || '';
    if (status === 'approved' && !nextProductionId) {
      next(apiError('PRODUCTION_REQUIRED', 400));
      return;
    }
    if (nextProductionId) {
      const productionSnap = await db().doc(`productions/${nextProductionId}`).get();
      if (!productionSnap.exists) {
        next(apiError('PRODUCTION_NOT_FOUND', 404));
        return;
      }
    }

    const nextProductionIds = status === 'approved'
      ? (target.status === 'pending'
          ? [nextProductionId]
          : Array.from(new Set([...currentProductionIds, nextProductionId].filter(Boolean))))
      : currentProductionIds;
    const batch = db().batch();
    batch.update(targetRef, {
      status,
      ...(status === 'approved' ? {
        role: isAdmin ? requestedRole : 'actor',
        productionIds: nextProductionIds,
        activeProductionId: target.status === 'pending'
          ? nextProductionId
          : (currentProductionIds.includes(target.activeProductionId) ? target.activeProductionId : nextProductionId),
      } : {}),
      updatedAt: FieldValue.serverTimestamp(),
    });
    const auditRef = db().collection('admin_audit_logs').doc();
    batch.set(auditRef, auditLogData(res, `user.status.${status}`, 'user', targetUid, {
      productionId: nextProductionId || null,
      previousStatus: typeof target.status === 'string' ? target.status : null,
      requestedRole,
      grantedRole: status === 'approved' ? (isAdmin ? requestedRole : 'actor') : null,
    }));
    await batch.commit();
    res.json({ ok: true });
  } catch (error) {
    console.error('Failed to update user status.');
    next(error as Error);
  }
});

// GET /staff/production/:productionId/checkins
staffRouter.get('/staff/production/:productionId/checkins', async (req: Request, res: Response, next: NextFunction) => {
  const role = res.locals.role;
  const requesterProfile = res.locals.requesterProfile as RequesterProfile | null;
  const productionId = req.params.productionId;

  if (!canUseStaffGateway(requesterProfile)) {
    next(new Error('UNAUTHORIZED'));
    return;
  }

  if (!(await canAccessProduction(requesterProfile, productionId))) {
    const err = new Error('FORBIDDEN');
    (err as Error & { status?: number }).status = 403;
    next(err);
    return;
  }

  try {
    const snap = await db().collection('checkins')
      .where('productionId', '==', productionId)
      .orderBy('createdAt', 'desc')
      .limit(150)
      .get();

    const usersSnap = await db().collection('users')
      .where('role', '==', 'actor')
      .where('status', '==', 'approved')
      .where('productionIds', 'array-contains', productionId)
      .get();
    const usersMap = new Map<string, Record<string, unknown>>();
    usersSnap.docs.forEach((uDoc) => {
      usersMap.set(uDoc.id, uDoc.data());
    });

    const latestByUser = new Map<string, Record<string, unknown>>();
    const historyByUser = new Map<string, FirebaseFirestore.DocumentData[]>();

    snap.docs.forEach((docSnap) => {
      const data = docSnap.data();
      const userId = data.userId;
      if (!userId) return;

      const history = historyByUser.get(userId) ?? [];
      history.push(data);
      historyByUser.set(userId, history);

      if (latestByUser.has(userId)) return;

      const lastCheckinISO = data.createdAt ? new Date(data.createdAt.toMillis()).toISOString() : null;

      const userProfile = usersMap.get(userId) || {};
      if (userProfile.role !== 'actor') return;

      const privacySettings = (userProfile.privacySettings && typeof userProfile.privacySettings === 'object'
        ? userProfile.privacySettings
        : {
        shareDetailedPain: false,
        shareCoachingMessage: false,
      }) as { shareDetailedPain?: boolean; shareCoachingMessage?: boolean };

      const privilegedRole = role === 'trainer' || role === 'admin';
      const shareDetailedPain = privilegedRole && privacySettings.shareDetailedPain === true;
      const shareCoachingMessage = privilegedRole && privacySettings.shareCoachingMessage === true;

      const item: Record<string, unknown> = {
        actor_id: userId,
        actor_code: `ACT_${userId.slice(0, 6).toUpperCase()}`,
        actor_name: typeof userProfile.displayName === 'string' ? userProfile.displayName : '',
        actor_email: privilegedRole && typeof userProfile.email === 'string' ? userProfile.email : '',
        photo_url: '',
        status: data.metrics?.status || 'MISSING',
        scores: data.metrics ? {
          sleep: Math.round(data.metrics.subscores?.sleepRecovery ?? data.metrics.labels?.sleep ?? 0),
          recovery: Math.round(data.metrics.readiness ?? 0),
          strain: Math.round(data.metrics.labels?.load ?? 0)
        } : null,
        date: typeof data.date === 'string' ? data.date : null,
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
            pain: shareDetailedPain ? Math.round(data.metrics.burden?.pain ?? 0) : 0,
            mental: privilegedRole ? Math.round(data.metrics.burden?.mental ?? 0) : 0,
            illness: privilegedRole ? Math.round(data.metrics.burden?.illness ?? 0) : 0,
            scene: Math.round(data.metrics.burden?.scene ?? 0),
          },
          risk_flags: privilegedRole && Array.isArray(data.metrics.riskFlags)
            ? data.metrics.riskFlags.slice(0, 5).map((flag: Record<string, unknown>) => {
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
          focus_area: typeof data.answers.focusArea === 'string'
            ? data.answers.focusArea.trim().slice(0, 120) || 'General'
            : 'General',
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

    usersMap.forEach((userProfile, userId) => {
      if (latestByUser.has(userId)) return;

      const privilegedRole = role === 'trainer' || role === 'admin';
      latestByUser.set(userId, {
        actor_id: userId,
        actor_code: `ACT_${userId.slice(0, 6).toUpperCase()}`,
        actor_name: typeof userProfile.displayName === 'string' ? userProfile.displayName : '',
        actor_email: privilegedRole && typeof userProfile.email === 'string' ? userProfile.email : '',
        photo_url: '',
        status: 'MISSING',
        scores: null,
        date: null,
        last_checkin: null,
        metrics: null,
        answers: null,
        drivers_top3: [],
        context_sentence: '오늘 데일리 체크가 아직 없습니다.',
      });
    });

    const healthSnap = await db().collection('actor_health_shared_views')
      .where('productionIds', 'array-contains', productionId)
      .limit(200)
      .get();

    const healthByActor = new Map<string, ActorHealthSummary>();
    healthSnap.docs.forEach((docSnap) => {
      const data = docSnap.data();
      const consent = data.sharingConsent || {};
      if (consent.healthDataConsent === true && consent.shareWorkSummaryWithStaff === true) {
        healthByActor.set(docSnap.id, summarizeHealthRecord({
          ...data,
          healthEvents: toRecordList(data.healthEvents)
            .filter((event) => event.productionId === productionId),
        }));
      }
    });

    latestByUser.forEach((item, userId) => {
      item.health_summary = healthByActor.get(userId) ?? summarizeHealthRecord(null);
      item.trend_summary = buildTrendSummary(historyByUser.get(userId) ?? []);
    });

    res.json(Array.from(latestByUser.values()));
  } catch {
    console.error('Failed to get production checkins.');
    next(new Error('Internal Server Error'));
  }
});
