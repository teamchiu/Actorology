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
const firestore_1 = require("firebase-admin/firestore");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
admin.initializeApp();
const db = admin.firestore();
function toStringList(value) {
    return Array.isArray(value) ? value.filter((item) => typeof item === 'string') : [];
}
function toRecordList(value) {
    return Array.isArray(value) ? value.filter((item) => item && typeof item === 'object') : [];
}
function summarizeHealthRecord(data) {
    const baseline = (data === null || data === void 0 ? void 0 : data.baseline) && typeof data.baseline === 'object'
        ? data.baseline
        : {};
    const injuryHistory = toRecordList(data === null || data === void 0 ? void 0 : data.injuryHistory);
    const carePlans = toRecordList(data === null || data === void 0 ? void 0 : data.carePlans);
    const treatmentLog = toRecordList(data === null || data === void 0 ? void 0 : data.treatmentLog);
    const rehabProgress = toRecordList(data === null || data === void 0 ? void 0 : data.rehabProgress);
    const healthEvents = toRecordList(data === null || data === void 0 ? void 0 : data.healthEvents);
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
    const baselineComplete = Boolean(baseline.chronicConditions ||
        baseline.medicalHistory ||
        baseline.medications ||
        baseline.allergies ||
        baseline.workLimitations ||
        baselineRiskAreas.length);
    const careStatus = latestRehab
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
        rehab_phase: typeof (latestRehab === null || latestRehab === void 0 ? void 0 : latestRehab.phase) === 'string' ? latestRehab.phase : undefined,
        last_treatment_at: typeof (latestTreatment === null || latestTreatment === void 0 ? void 0 : latestTreatment.performedAt) === 'string' ? latestTreatment.performedAt : undefined,
        last_health_event_at: typeof (latestHealthEvent === null || latestHealthEvent === void 0 ? void 0 : latestHealthEvent.date) === 'string' ? latestHealthEvent.date : undefined,
        risk_areas: riskAreas,
        care_status: careStatus,
    };
}
async function loadRequesterProfile(uid, claimRole) {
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
function canUseStaffGateway(profile) {
    return !!profile &&
        (profile.role === 'staff' || profile.role === 'trainer' || profile.role === 'admin') &&
        (profile.role === 'admin' || profile.status === 'approved');
}
function isNonActorRole(profile) {
    return (profile === null || profile === void 0 ? void 0 : profile.role) === 'staff' || (profile === null || profile === void 0 ? void 0 : profile.role) === 'trainer' || (profile === null || profile === void 0 ? void 0 : profile.role) === 'admin';
}
function canAccessProduction(profile, productionId) {
    if (!canUseStaffGateway(profile))
        return false;
    if ((profile === null || profile === void 0 ? void 0 : profile.role) === 'admin')
        return true;
    return (profile === null || profile === void 0 ? void 0 : profile.productionIds.includes(productionId)) === true;
}
async function canAccessActor(profile, actorId) {
    var _a;
    if (!canUseStaffGateway(profile))
        return false;
    if ((profile === null || profile === void 0 ? void 0 : profile.role) === 'admin')
        return true;
    const actorSnap = await db.doc(`users/${actorId}`).get();
    if (!actorSnap.exists)
        return false;
    const actorProductionIds = toStringList((_a = actorSnap.data()) === null || _a === void 0 ? void 0 : _a.productionIds);
    return actorProductionIds.some((productionId) => profile === null || profile === void 0 ? void 0 : profile.productionIds.includes(productionId));
}
const app = (0, express_1.default)();
app.disable('x-powered-by');
app.use((0, cors_1.default)({ origin: true }));
app.use(express_1.default.json());
app.use((req, res, next) => {
    res.setHeader('x-debug-req-path', req.path);
    res.setHeader('x-debug-req-url', req.url);
    next();
});
app.use((req, _res, next) => {
    if (req.url === '/api') {
        req.url = '/';
    }
    else if (req.url.startsWith('/api/')) {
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
        let profile = null;
        await db.runTransaction(async (tx) => {
            const bootstrapSnap = await tx.get(bootstrapRef);
            const existingAdminSnap = await tx.get(db.collection('users')
                .where('role', '==', 'admin')
                .where('status', '==', 'approved')
                .limit(1));
            if (bootstrapSnap.exists || !existingAdminSnap.empty) {
                const userSnap = await tx.get(userRef);
                profile = userSnap.exists ? userSnap.data() || null : null;
                return;
            }
            const userSnap = await tx.get(userRef);
            const current = userSnap.exists ? userSnap.data() || {} : {};
            const productionIds = Array.isArray(current.productionIds) ? current.productionIds : [];
            const nextProfile = Object.assign(Object.assign({}, current), { displayName: current.displayName || displayName, email: current.email || email, role: 'admin', status: 'approved', activeProductionId: current.activeProductionId || productionIds[0] || '', productionIds, updatedAt: firestore_1.FieldValue.serverTimestamp() });
            tx.set(userRef, nextProfile, { merge: true });
            tx.set(bootstrapRef, {
                uid,
                email,
                createdAt: firestore_1.FieldValue.serverTimestamp(),
            });
            bootstrapped = true;
            profile = nextProfile;
        });
        if (!profile) {
            const userSnap = await userRef.get();
            profile = userSnap.exists ? userSnap.data() || null : null;
        }
        res.json({ success: true, bootstrapped, profile });
    }
    catch (error) {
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
    }
    catch (error) {
        if (error.code === 'auth/user-not-found') {
            res.json({ exists: false });
        }
        else {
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
    }
    catch (error) {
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
    }
    catch (error) {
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
    const toKSTISO = (d) => {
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
        const requesterProfile = res.locals.requesterProfile;
        if (isNonActorRole(requesterProfile)) {
            const err = new Error('FORBIDDEN');
            err.status = 403;
            next(err);
            return;
        }
        const actorId = res.locals.uid;
        const { window_id, sleep_quality, sleep_duration_bucket, fatigue, soreness, pain, clarity, function_limit, movement_avoidance, tags } = req.body;
        const valid5 = [0, 25, 50, 75, 100];
        const durationMap = { LE_4: 25, H5_6: 55, H6_7: 75, GE_8: 95, GE_10: 95 };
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
            if (!valid5.includes(function_limit))
                throw new Error('Invalid function limit');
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
                timestamp: firestore_1.FieldValue.serverTimestamp()
            };
            const cleanCheckinPayload = Object.fromEntries(Object.entries(checkinPayload).filter(([_, v]) => v !== undefined));
            t.set(checkinRef, cleanCheckinPayload);
            t.set(windowRef, {
                window_id,
                scores: { sleep, recovery, strain },
                status,
                context_sentence: 'Server authoritative computation',
                drivers_top3: ['fatigue', 'soreness'],
                timestamp: firestore_1.FieldValue.serverTimestamp()
            });
        });
        res.json({ success: true, window_id });
    }
    catch (e) {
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
    }
    catch (e) {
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
    }
    catch (e) {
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
            .map(doc => doc.data().status)
            .reverse();
        res.json({ timeline_list: statuses });
    }
    catch (e) {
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
    const requesterProfile = res.locals.requesterProfile;
    if (!requesterProfile || !canUseStaffGateway(requesterProfile)) {
        next(new Error('UNAUTHORIZED'));
        return;
    }
    try {
        const actorId = req.params.id;
        if (!(await canAccessActor(requesterProfile, actorId))) {
            const err = new Error('FORBIDDEN');
            err.status = 403;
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
        const responseDto = {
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
    }
    catch (e) {
        next(new Error('Internal Server Error'));
    }
});
// GET /staff/actor/:id/health-record
app.get('/staff/actor/:id/health-record', async (req, res, next) => {
    const requesterProfile = res.locals.requesterProfile;
    if (!requesterProfile || !canUseStaffGateway(requesterProfile)) {
        next(new Error('UNAUTHORIZED'));
        return;
    }
    if (requesterProfile.role !== 'admin') {
        const err = new Error('FORBIDDEN');
        err.status = 403;
        next(err);
        return;
    }
    try {
        const actorId = req.params.id;
        if (!(await canAccessActor(requesterProfile, actorId))) {
            const err = new Error('FORBIDDEN');
            err.status = 403;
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
    }
    catch (e) {
        next(new Error('Internal Server Error'));
    }
});
// PUT /staff/actor/:id/health-record
app.put('/staff/actor/:id/health-record', async (req, res, next) => {
    var _a;
    const requesterProfile = res.locals.requesterProfile;
    if (!requesterProfile || !canUseStaffGateway(requesterProfile)) {
        next(new Error('UNAUTHORIZED'));
        return;
    }
    if (requesterProfile.role !== 'admin') {
        const err = new Error('FORBIDDEN');
        err.status = 403;
        next(err);
        return;
    }
    try {
        const actorId = req.params.id;
        if (!(await canAccessActor(requesterProfile, actorId))) {
            const err = new Error('FORBIDDEN');
            err.status = 403;
            next(err);
            return;
        }
        const actorSnap = await db.doc(`users/${actorId}`).get();
        const actorProductionIds = toStringList((_a = actorSnap.data()) === null || _a === void 0 ? void 0 : _a.productionIds);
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
            updatedAt: firestore_1.FieldValue.serverTimestamp(),
            updatedBy: requesterProfile.uid,
        };
        await db.doc(`actor_health_records/${actorId}`).set(record, { merge: true });
        res.json({
            success: true,
            actor_id: actorId,
            health_summary: summarizeHealthRecord(record),
        });
    }
    catch (e) {
        next(new Error('Internal Server Error'));
    }
});
// GET /staff/production/:productionId/checkins - Zero-Trust gateway for all actor checkins in production
app.get('/staff/production/:productionId/checkins', async (req, res, next) => {
    const role = res.locals.role;
    const requesterProfile = res.locals.requesterProfile;
    const productionId = req.params.productionId;
    if (!canUseStaffGateway(requesterProfile)) {
        next(new Error('UNAUTHORIZED'));
        return;
    }
    if (!canAccessProduction(requesterProfile, productionId)) {
        const err = new Error('FORBIDDEN');
        err.status = 403;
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
        const usersMap = new Map();
        usersSnap.docs.forEach((uDoc) => {
            usersMap.set(uDoc.id, uDoc.data());
        });
        const latestByUser = new Map();
        snap.docs.forEach((docSnap) => {
            var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s, _t, _u, _v, _w, _x, _y, _z, _0, _1, _2, _3, _4, _5, _6, _7, _8, _9, _10, _11, _12, _13, _14;
            const data = docSnap.data();
            const userId = data.userId;
            if (!userId || latestByUser.has(userId))
                return;
            const lastCheckinISO = data.createdAt ? new Date(data.createdAt.toMillis()).toISOString() : null;
            const userProfile = usersMap.get(userId) || {};
            if (userProfile.role !== 'actor')
                return;
            const privacySettings = userProfile.privacySettings || {
                shareDetailedPain: true,
                shareCoachingMessage: true,
            };
            const shareDetailedPain = privacySettings.shareDetailedPain !== false;
            const shareCoachingMessage = privacySettings.shareCoachingMessage !== false;
            const item = {
                actor_id: userId,
                actor_code: `ACT_${userId.slice(0, 6).toUpperCase()}`,
                actor_name: typeof userProfile.displayName === 'string' ? userProfile.displayName : '',
                actor_email: typeof userProfile.email === 'string' ? userProfile.email : '',
                photo_url: typeof userProfile.photoURL === 'string' ? userProfile.photoURL : '',
                status: ((_a = data.metrics) === null || _a === void 0 ? void 0 : _a.status) || 'MISSING',
                scores: data.metrics ? {
                    sleep: Math.round((_e = (_c = (_b = data.metrics.subscores) === null || _b === void 0 ? void 0 : _b.sleepRecovery) !== null && _c !== void 0 ? _c : (_d = data.metrics.labels) === null || _d === void 0 ? void 0 : _d.sleep) !== null && _e !== void 0 ? _e : 0),
                    recovery: Math.round((_f = data.metrics.readiness) !== null && _f !== void 0 ? _f : 0),
                    strain: Math.round((_h = (_g = data.metrics.labels) === null || _g === void 0 ? void 0 : _g.load) !== null && _h !== void 0 ? _h : 0)
                } : null,
                last_checkin: lastCheckinISO,
                metrics: data.metrics ? {
                    readiness: Math.round((_j = data.metrics.readiness) !== null && _j !== void 0 ? _j : 0),
                    scene_risk: Math.round((_k = data.metrics.sceneRisk) !== null && _k !== void 0 ? _k : 0),
                    scene_strain: Number((_l = data.metrics.sceneStrain) !== null && _l !== void 0 ? _l : 0),
                    confidence: Math.round((_m = data.metrics.confidence) !== null && _m !== void 0 ? _m : 0),
                    action_level: data.metrics.actionLevel || 'Green',
                    subscores: {
                        sleep_recovery: Math.round((_r = (_p = (_o = data.metrics.subscores) === null || _o === void 0 ? void 0 : _o.sleepRecovery) !== null && _p !== void 0 ? _p : (_q = data.metrics.labels) === null || _q === void 0 ? void 0 : _q.sleep) !== null && _r !== void 0 ? _r : 0),
                        body_readiness: Math.round((_u = (_t = (_s = data.metrics.subscores) === null || _s === void 0 ? void 0 : _s.bodyReadiness) !== null && _t !== void 0 ? _t : data.metrics.readiness) !== null && _u !== void 0 ? _u : 0),
                        mental_readiness: Math.round((_x = (_w = (_v = data.metrics.subscores) === null || _v === void 0 ? void 0 : _v.mentalReadiness) !== null && _w !== void 0 ? _w : data.metrics.readiness) !== null && _x !== void 0 ? _x : 0),
                        strain_reserve: Math.round((_z = (_y = data.metrics.subscores) === null || _y === void 0 ? void 0 : _y.strainReserve) !== null && _z !== void 0 ? _z : 0),
                        scene_tolerance: Math.round((_2 = (_1 = (_0 = data.metrics.subscores) === null || _0 === void 0 ? void 0 : _0.sceneTolerance) !== null && _1 !== void 0 ? _1 : data.metrics.readiness) !== null && _2 !== void 0 ? _2 : 0),
                    },
                    burden: {
                        fatigue: Math.round((_4 = (_3 = data.metrics.burden) === null || _3 === void 0 ? void 0 : _3.fatigue) !== null && _4 !== void 0 ? _4 : 0),
                        pain: Math.round((_6 = (_5 = data.metrics.burden) === null || _5 === void 0 ? void 0 : _5.pain) !== null && _6 !== void 0 ? _6 : 0),
                        mental: Math.round((_8 = (_7 = data.metrics.burden) === null || _7 === void 0 ? void 0 : _7.mental) !== null && _8 !== void 0 ? _8 : 0),
                        illness: Math.round((_10 = (_9 = data.metrics.burden) === null || _9 === void 0 ? void 0 : _9.illness) !== null && _10 !== void 0 ? _10 : 0),
                        scene: Math.round((_12 = (_11 = data.metrics.burden) === null || _11 === void 0 ? void 0 : _11.scene) !== null && _12 !== void 0 ? _12 : 0),
                    },
                    risk_flags: Array.isArray(data.metrics.riskFlags)
                        ? data.metrics.riskFlags.slice(0, 5).map((flag) => {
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
                item.drivers_top3 = ((_13 = data.metrics) === null || _13 === void 0 ? void 0 : _13.drivers_top3) || [];
                item.context_sentence = shareCoachingMessage
                    ? (((_14 = data.metrics) === null || _14 === void 0 ? void 0 : _14.context_sentence) || '')
                    : '비공개 (미공유)';
            }
            latestByUser.set(userId, item);
        });
        const healthSnap = await db.collection('actor_health_records')
            .where('productionIds', 'array-contains', productionId)
            .limit(200)
            .get();
        const healthByActor = new Map();
        healthSnap.docs.forEach((docSnap) => {
            healthByActor.set(docSnap.id, summarizeHealthRecord(docSnap.data()));
        });
        latestByUser.forEach((item, userId) => {
            var _a;
            item.health_summary = (_a = healthByActor.get(userId)) !== null && _a !== void 0 ? _a : summarizeHealthRecord(null);
        });
        res.json(Array.from(latestByUser.values()));
    }
    catch (e) {
        console.error('Failed to get production checkins:', e);
        next(new Error('Internal Server Error'));
    }
});
app.use('*', (req, res, next) => {
    const err = new Error('Not Found');
    err.status = 404;
    next(err);
});
app.use((err, req, res, next) => {
    let status = 400;
    let errorCode = '400';
    if (err.message === 'UNAUTHORIZED') {
        status = 401;
        errorCode = '401';
    }
    else if (err.status === 403 || err.message === 'FORBIDDEN') {
        status = 403;
        errorCode = '403';
    }
    else if (err.status === 404 || err.message === 'Not Found') {
        status = 404;
        errorCode = '404';
    }
    res.status(status).json({
        error_code: errorCode,
        message: err.message || 'Bad Request',
        request_id: res.locals.requestId || 'unknown'
    });
});
exports.api = (0, https_1.onRequest)({ region: "asia-northeast3" }, app);
//# sourceMappingURL=index.js.map