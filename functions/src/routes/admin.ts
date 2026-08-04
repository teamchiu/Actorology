import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { FieldValue } from 'firebase-admin/firestore';
import { db, isApprovedAdmin, toStringList, apiError } from '../helpers';
import { auditLogData, hasRecentAuthentication } from '../middleware';
import type { RequesterProfile } from '../types';

export const adminRouter = Router();

// GET /admin/control-center
adminRouter.get('/admin/control-center', async (_req: Request, res: Response, next: NextFunction) => {
  const requesterProfile = res.locals.requesterProfile as RequesterProfile | null;
  if (!isApprovedAdmin(requesterProfile)) {
    next(apiError('FORBIDDEN', 403));
    return;
  }
  try {
    const [usersSnap, productionsSnap, auditSnap] = await Promise.all([
      db().collection('users').limit(500).get(),
      db().collection('productions').limit(200).get(),
      db().collection('admin_audit_logs').orderBy('createdAt', 'desc').limit(40).get(),
    ]);
    const users = usersSnap.docs.map((snapshot) => snapshot.data());
    const productions = productionsSnap.docs.map((snapshot) => snapshot.data());
    const authAgeSeconds = Math.max(0, Math.floor(Date.now() / 1000) - Number(res.locals.authTime || 0));

    res.json({
      summary: {
        pendingUsers: users.filter((user) => user.status === 'pending').length,
        approvedUsers: users.filter((user) => user.status === 'approved').length,
        administrators: users.filter((user) => user.role === 'admin' && user.status === 'approved').length,
        activeProductions: productions.filter((production) => production.status !== 'archived').length,
      },
      security: {
        serverEnforcedAdminWrites: true,
        immutableAuditLog: true,
        recentAuthentication: authAgeSeconds <= 10 * 60,
        authenticationAgeSeconds: authAgeSeconds,
      },
      auditLogs: auditSnap.docs.map((snapshot) => {
        const data = snapshot.data();
        return {
          id: snapshot.id,
          actorUid: typeof data.actorUid === 'string' ? data.actorUid : '',
          actorRole: typeof data.actorRole === 'string' ? data.actorRole : '',
          action: typeof data.action === 'string' ? data.action : '',
          targetType: typeof data.targetType === 'string' ? data.targetType : '',
          targetId: typeof data.targetId === 'string' ? data.targetId : '',
          details: data.details && typeof data.details === 'object' ? data.details : {},
          requestId: typeof data.requestId === 'string' ? data.requestId : '',
          createdAt: data.createdAt?.toDate?.().toISOString?.() || null,
        };
      }),
    });
  } catch (error) {
    console.error('Failed to load admin control center:', error);
    next(new Error('Internal Server Error'));
  }
});

// POST /admin/users/:uid/production
adminRouter.post('/admin/users/:uid/production', async (req: Request, res: Response, next: NextFunction) => {
  const requesterProfile = res.locals.requesterProfile as RequesterProfile | null;
  if (!isApprovedAdmin(requesterProfile)) {
    next(apiError('FORBIDDEN', 403));
    return;
  }

  const targetUid = String(req.params.uid || '').trim();
  const productionId = typeof req.body?.productionId === 'string' ? req.body.productionId.trim() : '';
  const action = req.body?.action === 'add' || req.body?.action === 'remove'
    ? req.body.action as 'add' | 'remove'
    : null;
  if (!targetUid || !productionId || !action) {
    next(apiError('INVALID_PRODUCTION_MEMBERSHIP', 400));
    return;
  }
  if (action === 'remove' && !hasRecentAuthentication(res)) {
    next(apiError('REAUTH_REQUIRED', 401));
    return;
  }
  if (action === 'remove' && targetUid === requesterProfile?.uid) {
    next(apiError('CANNOT_REMOVE_SELF', 403));
    return;
  }

  try {
    const [targetSnap, productionSnap] = await Promise.all([
      db().doc(`users/${targetUid}`).get(),
      db().doc(`productions/${productionId}`).get(),
    ]);
    if (!targetSnap.exists) {
      next(apiError('USER_NOT_FOUND', 404));
      return;
    }
    if (!productionSnap.exists) {
      next(apiError('PRODUCTION_NOT_FOUND', 404));
      return;
    }

    const target = targetSnap.data() || {};
    const currentProductionIds = toStringList(target.productionIds);
    const nextProductionIds = action === 'add'
      ? Array.from(new Set([...currentProductionIds, productionId]))
      : currentProductionIds.filter((id) => id !== productionId);
    const targetRef = targetSnap.ref;
    const batch = db().batch();
    batch.update(targetRef, {
      productionIds: nextProductionIds,
      activeProductionId: nextProductionIds.includes(target.activeProductionId)
        ? target.activeProductionId
        : nextProductionIds[0] || '',
      ...(action === 'add' ? { status: 'approved' } : {}),
      updatedAt: FieldValue.serverTimestamp(),
    });
    batch.set(db().collection('admin_audit_logs').doc(), auditLogData(
      res,
      `user.production.${action}`,
      'user',
      targetUid,
      { productionId },
    ));
    await batch.commit();
    res.json({ ok: true });
  } catch (error) {
    console.error('Failed to update production membership:', error);
    next(error as Error);
  }
});

// POST /admin/productions
adminRouter.post('/admin/productions', async (req: Request, res: Response, next: NextFunction) => {
  const requesterProfile = res.locals.requesterProfile as RequesterProfile | null;
  if (!isApprovedAdmin(requesterProfile)) {
    next(apiError('FORBIDDEN', 403));
    return;
  }
  const adminProfile = requesterProfile as RequesterProfile;

  const productionId = typeof req.body?.productionId === 'string' ? req.body.productionId.trim() : '';
  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  if (!productionId || !title || productionId.length > 100 || title.length > 100 || /[/\\?*:"<>|]/.test(productionId)) {
    next(apiError('INVALID_PRODUCTION', 400));
    return;
  }

  try {
    const productionRef = db().doc(`productions/${productionId}`);
    const existing = await productionRef.get();
    if (existing.exists) {
      next(apiError('PRODUCTION_ALREADY_EXISTS', 409));
      return;
    }
    const batch = db().batch();
    batch.create(productionRef, {
      title,
      status: 'active',
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    const adminRef = db().doc(`users/${adminProfile.uid}`);
    batch.update(adminRef, {
      productionIds: Array.from(new Set([...adminProfile.productionIds, productionId])),
      ...(adminProfile.productionIds.length === 0 ? { activeProductionId: productionId } : {}),
      updatedAt: FieldValue.serverTimestamp(),
    });
    batch.set(db().collection('admin_audit_logs').doc(), auditLogData(
      res,
      'production.create',
      'production',
      productionId,
      { title },
    ));
    await batch.commit();
    res.status(201).json({ ok: true, productionId });
  } catch (error) {
    console.error('Failed to create production:', error);
    next(error as Error);
  }
});
