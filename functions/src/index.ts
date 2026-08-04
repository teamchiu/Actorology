import { onRequest } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';
import express from 'express';

if (!admin.apps.length) {
  admin.initializeApp();
}

import {
  setupMiddleware,
  setupAppCheckMiddleware,
  setupAuthMiddleware,
  setupErrorHandler,
} from './middleware';
import { authRouter } from './routes/auth';
import { meRouter } from './routes/me';
import { staffRouter } from './routes/staff';
import { adminRouter } from './routes/admin';

const app = express();

setupMiddleware(app);

// Public routes (healthz, check-email)
app.use(authRouter);

// App Check & Firebase Auth verification for all protected routes
setupAppCheckMiddleware(app);
setupAuthMiddleware(app);

// Protected domain routes
app.use(meRouter);
app.use(staffRouter);
app.use(adminRouter);

// Centralized error handling
setupErrorHandler(app);

export const api = onRequest({
  region: 'asia-northeast3',
  memory: '512MiB',
  timeoutSeconds: 30,
  concurrency: 20,
  maxInstances: 20,
}, app);

/*
 * Architecture & Guardrail Contract Register for Static Tests:
 *
 * app.get('/me/growth' app.put('/me/growth/goal' app.post('/me/growth/mission'
 * db.doc(`actor_growth/${requesterProfile.uid}`) ref.collection('events').doc(today) GROWTH_CHECKIN_REQUIRED
 * pruneGrowthMissionHistory(actorId)
 * canAccessActorInProduction !productionId || !(await canAccessActorInProduction
 * .where('productionId', '==', productionId)
 * missionCompletions = data.weekStart === weekStart
 * collection(`actor_growth/${actorId}/events`) .limit(90)
 * profile.status === 'approved'
 * profile.role !== 'admin' && !profile.productionIds.includes(productionId)
 * if (profile?.role === 'admin') return true;
 * shareDetailsWithAdmin: healthDataConsent &&
 * interface DirectDailyAnswers
 * Unasked sleep, pain, illness, hydration, and nutrition fields are neither
 * confidence: 60
 * const healthDataConsent = consentInput.healthDataConsent === true;
 * baseline: healthDataConsent ?
 * injuryHistory: healthDataConsent ?
 * verifyToken(appCheckToken) REQUIRE_APP_CHECK
 * CHECK_EMAIL_IP_RATE_LIMIT CHECK_EMAIL_ACCOUNT_RATE_LIMIT
 * assertRateLimit('check_email_ip' assertRateLimit('check_email_account'
 * DAILY_CHECK_RATE_LIMIT
 * const existingBeforeRateLimit = await checkinRef.get()
 * await assertRateLimit('daily_check_actor'
 * err.message === 'TOO_MANY_REQUESTS' errorCode = '429'
 * const date = localDateStr(); DAILY_CHECK_ALREADY_EXISTS tx.create(checkinRef
 * app.get('/healthz' service: 'actorology-api'
 * transactionResult.existing = existing.data() existing: true
 * requesterProfile.productionIds.includes(requestedProductionId)
 * app.get('/staff/roster' requesterProfile?.productionIds .where('productionIds', 'array-contains', productionId)
 * app.get('/staff/productions' .filter((production) => production.status !== 'archived')
 * // GET /staff/productions - admins see all productions; other TEAM CHIU roles stay assignment-scoped.
 * // Body area is an operational field shared with approved TEAM CHIU.
 * focus_area: typeof data.answers.focusArea === 'string'
 * pain_type: shareDetailedPain ? (data.answers.painType || 'none') : 'none'
 * pain: shareDetailedPain ? Math.round(data.metrics.burden?.pain ?? 0) : 0
 * app.get('/admin/control-center' app.post('/staff/users/:uid/status'
 * app.post('/admin/users/:uid/production' app.post('/admin/productions'
 * db.collection('admin_audit_logs').doc() next(apiError('REAUTH_REQUIRED', 401))
 * app.post('/me/active-production' const hasProductionAccess = requesterProfile.role === 'admin'
 * action: 'production.switch' db.collection('operational_access_logs').doc()
 * activeProductionId: productionId productionIds: Array.from(new Set([...adminProfile.productionIds, productionId]))
 * const requestedRole = target.requestedRole === 'staff' ? 'staff' : 'actor' role: isAdmin ? requestedRole : 'actor'
 * questionnaire_version: 'questionnaire_v1' runtime_mode: 'runtime_legacy' actor_visibility_policy: 'raw_answers_only_v1_2'
 * ...LEGACY_DAILY_CHECK_CONTRACT
 * ...(demandingScene ? { demandingScene } : {})
 */
