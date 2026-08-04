import express from 'express';
import cors from 'cors';
import * as admin from 'firebase-admin';
import { getAppCheck } from 'firebase-admin/app-check';
import { FieldValue } from 'firebase-admin/firestore';
import { randomUUID } from 'crypto';
import { loadRequesterProfile } from './helpers';

export function shouldRequireAppCheck() {
  return process.env.REQUIRE_APP_CHECK === 'true' || process.env.FUNCTIONS_REQUIRE_APP_CHECK === 'true';
}

export function hasRecentAuthentication(res: express.Response, maxAgeSeconds = 10 * 60) {
  const authTime = Number(res.locals.authTime || 0);
  return authTime > 0 && Math.floor(Date.now() / 1000) - authTime <= maxAgeSeconds;
}

export function auditLogData(
  res: express.Response,
  action: string,
  targetType: 'user' | 'production' | 'security',
  targetId: string,
  details: Record<string, unknown> = {},
) {
  return {
    actorUid: String(res.locals.uid || ''),
    actorRole: String(res.locals.role || ''),
    action,
    targetType,
    targetId,
    details,
    requestId: String(res.locals.requestId || ''),
    createdAt: FieldValue.serverTimestamp(),
  };
}

export function setupMiddleware(app: express.Express) {
  app.disable('x-powered-by');
  const allowedOrigins = new Set([
    'https://team-chiu-os.web.app',
    'https://team-chiu-os.firebaseapp.com',
    'http://127.0.0.1:5173',
    'http://localhost:5173',
  ]);
  app.use(cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) callback(null, true);
      else callback(new Error('CORS_ORIGIN_DENIED'));
    },
  }));
  app.use(express.json({ limit: '64kb' }));

  app.use((req, _res, next) => {
    if (req.url === '/api') {
      req.url = '/';
    } else if (req.url.startsWith('/api/')) {
      req.url = req.url.slice(4);
    }
    next();
  });

  app.use((_req, res, next) => {
    res.locals.requestId = randomUUID();
    next();
  });
}

export function setupAppCheckMiddleware(app: express.Express) {
  app.use(async (req, _res, next) => {
    if (!shouldRequireAppCheck() || req.method === 'OPTIONS') {
      next();
      return;
    }

    const appCheckToken = req.get('X-Firebase-AppCheck');
    if (!appCheckToken) {
      next(new Error('UNAUTHORIZED'));
      return;
    }

    try {
      await getAppCheck().verifyToken(appCheckToken);
      next();
    } catch (error) {
      console.error('App Check verification failed:', error);
      next(new Error('UNAUTHORIZED'));
    }
  });
}

export function setupAuthMiddleware(app: express.Express) {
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
      res.locals.authTime = decodedToken.auth_time || 0;
      
      const requesterProfile = await loadRequesterProfile(decodedToken.uid, decodedToken.role);
      res.locals.role = requesterProfile.role;
      res.locals.requesterProfile = requesterProfile;
      
      next();
    } catch (error) {
      console.error('Auth Verification Failed:', error);
      next(new Error('UNAUTHORIZED'));
    }
  });
}

export function setupErrorHandler(app: express.Express) {
  app.use('*', (_req, _res, next) => {
    const err = new Error('Not Found');
    (err as Error & { status?: number }).status = 404;
    next(err);
  });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  app.use((err: Error & { status?: number }, req: express.Request, res: express.Response, _next: express.NextFunction) => {
    let status = Number.isInteger(err.status) && (err.status as number) >= 400 && (err.status as number) <= 599
      ? err.status as number
      : 500;
    let errorCode = String(status);
    let publicMessage = status >= 500 ? 'INTERNAL_SERVER_ERROR' : 'REQUEST_FAILED';
    
    if (err.message === 'UNAUTHORIZED') {
      status = 401;
      errorCode = '401';
      publicMessage = 'UNAUTHORIZED';
    } else if (
      err.message === 'CONSENT_REQUIRED' ||
      err.message === 'CONSENT_VERSION_MISMATCH' ||
      err.message === 'CONSENT_INVALID'
    ) {
      status = 403;
      errorCode = err.message;
      publicMessage = err.message;
    } else if (err.status === 403 || err.message === 'FORBIDDEN') {
      status = 403;
      errorCode = '403';
      publicMessage = 'FORBIDDEN';
    } else if (err.status === 429 || err.message === 'TOO_MANY_REQUESTS') {
      status = 429;
      errorCode = '429';
      publicMessage = 'TOO_MANY_REQUESTS';
    } else if (err.status === 404 || err.message === 'Not Found') {
      status = 404;
      errorCode = '404';
      publicMessage = 'NOT_FOUND';
    } else if (err.message === 'REAUTH_REQUIRED') {
      status = 401;
      errorCode = 'REAUTH_REQUIRED';
      publicMessage = 'REAUTH_REQUIRED';
    } else if (
      err.message.startsWith('INVALID_') ||
      err.message === 'PRODUCTION_REQUIRED'
    ) {
      status = err.status || 400;
      errorCode = err.message;
      publicMessage = err.message;
    } else if (
      err.message === 'USER_NOT_FOUND' ||
      err.message === 'PRODUCTION_NOT_FOUND' ||
      err.message === 'PRODUCTION_ALREADY_EXISTS' ||
      err.message === 'CANNOT_CHANGE_OWN_STATUS' ||
      err.message === 'CANNOT_REMOVE_SELF' ||
      err.message === 'ADMIN_STATUS_REQUIRES_SEPARATE_GOVERNANCE'
    ) {
      status = err.status || 400;
      errorCode = err.message;
      publicMessage = err.message;
    } else if (err.message === 'GROWTH_CHECKIN_REQUIRED') {
      status = 409;
      errorCode = 'GROWTH_CHECKIN_REQUIRED';
      publicMessage = 'GROWTH_CHECKIN_REQUIRED';
    } else if (err.message === 'DAILY_CHECK_ALREADY_EXISTS') {
      status = 409;
      errorCode = 'DAILY_CHECK_ALREADY_EXISTS';
      publicMessage = 'DAILY_CHECK_ALREADY_EXISTS';
    } else if (err.message.startsWith('INVALID_DAILY_CHECK_') || err.message.startsWith('INVALID_GROWTH_')) {
      status = 400;
      errorCode = '400';
      publicMessage = err.message;
    }

    const logPayload = {
      requestId: res.locals.requestId || 'unknown',
      method: req.method,
      path: req.path,
      status,
      errorCode,
      message: err.message,
    };

    if (status >= 500) {
      console.error(JSON.stringify({ severity: 'ERROR', ...logPayload }));
    } else if (status === 401 || status === 403 || status === 429) {
      console.warn(JSON.stringify({ severity: 'WARNING', ...logPayload }));
    }

    res.status(status).json({
      error_code: errorCode,
      message: publicMessage,
      request_id: res.locals.requestId || 'unknown'
    });
  });
}
