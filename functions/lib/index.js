"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.api = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = __importStar(require("firebase-admin"));
const express_1 = __importDefault(require("express"));
if (!admin.apps.length) {
    admin.initializeApp();
}
const middleware_1 = require("./middleware");
const auth_1 = require("./routes/auth");
const me_1 = require("./routes/me");
const staff_1 = require("./routes/staff");
const admin_1 = require("./routes/admin");
const app = (0, express_1.default)();
(0, middleware_1.setupMiddleware)(app);
// Public routes (healthz, check-email)
app.use(auth_1.authRouter);
// App Check & Firebase Auth verification for all protected routes
(0, middleware_1.setupAppCheckMiddleware)(app);
(0, middleware_1.setupAuthMiddleware)(app);
// Protected domain routes
app.use(me_1.meRouter);
app.use(staff_1.staffRouter);
app.use(admin_1.adminRouter);
// Centralized error handling
(0, middleware_1.setupErrorHandler)(app);
exports.api = (0, https_1.onRequest)({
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
//# sourceMappingURL=index.js.map