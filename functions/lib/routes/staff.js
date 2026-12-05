"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.staffRouter = void 0;
const express_1 = require("express");
const firestore_1 = require("firebase-admin/firestore");
const helpers_1 = require("../helpers");
const scienceEngine_1 = require("../scienceEngine");
const healthRecord_1 = require("../healthRecord");
const middleware_1 = require("../middleware");
exports.staffRouter = (0, express_1.Router)();
// GET /staff/actor/:id/today
exports.staffRouter.get('/staff/actor/:id/today', async (req, res, next) => {
    const role = res.locals.role;
    const requesterProfile = res.locals.requesterProfile;
    if (!requesterProfile || !(0, helpers_1.canUseStaffGateway)(requesterProfile)) {
        next(new Error('UNAUTHORIZED'));
        return;
    }
    try {
        const actorId = req.params.id;
        if (!(await (0, helpers_1.canAccessActor)(requesterProfile, actorId))) {
            const err = new Error('FORBIDDEN');
            err.status = 403;
            next(err);
            return;
        }
        const snap = await (0, helpers_1.db)().collection(`actors/${actorId}/day_windows`)
            .orderBy('timestamp', 'desc')
            .limit(1)
            .get();
        if (snap.empty) {
            res.json({ actor_code: actorId, status: 'MISSING', scores: null, last_checkin: null });
            return;
        }
        const data = snap.docs[0].data();
        const actorSnap = await (0, helpers_1.db)().doc(`users/${actorId}`).get();
        const actorProfile = actorSnap.exists ? actorSnap.data() || {} : {};
        const privacySettings = actorProfile.privacySettings || {
            shareDetailedPain: false,
            shareCoachingMessage: false,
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
    catch (_a) {
        next(new Error('Internal Server Error'));
    }
});
// GET /staff/actor/:id/checkins
exports.staffRouter.get('/staff/actor/:id/checkins', async (req, res, next) => {
    var _a, _b;
    const requesterProfile = res.locals.requesterProfile;
    if (!requesterProfile || !(0, helpers_1.canUseStaffGateway)(requesterProfile)) {
        next(new Error('UNAUTHORIZED'));
        return;
    }
    try {
        const actorId = req.params.id;
        const productionId = typeof req.query.productionId === 'string' ? req.query.productionId.trim() : '';
        const limitRaw = Number((_b = (_a = req.query.limit) !== null && _a !== void 0 ? _a : req.query.days) !== null && _b !== void 0 ? _b : 28);
        const limit = Number.isFinite(limitRaw) ? Math.max(7, Math.min(90, Math.round(limitRaw))) : 28;
        if (!productionId || !(await (0, helpers_1.canAccessActorInProduction)(requesterProfile, actorId, productionId))) {
            const err = new Error('FORBIDDEN');
            err.status = 403;
            next(err);
            return;
        }
        const queryRef = (0, helpers_1.db)().collection('checkins')
            .where('userId', '==', actorId)
            .where('productionId', '==', productionId)
            .orderBy('date', 'desc')
            .limit(limit);
        const snap = await queryRef.get();
        const items = snap.docs
            .map((docSnap) => {
            var _a, _b;
            const data = docSnap.data();
            return {
                id: docSnap.id,
                actor_id: actorId,
                production_id: data.productionId || productionId || null,
                date: data.date || ((_a = data.metrics) === null || _a === void 0 ? void 0 : _a.date) || '',
                created_at: data.createdAt ? new Date(data.createdAt.toMillis()).toISOString() : null,
                answers: data.answers || ((_b = data.metrics) === null || _b === void 0 ? void 0 : _b.answers) || null,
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
    }
    catch (_c) {
        console.error('Failed to get actor checkin history.');
        next(new Error('Internal Server Error'));
    }
});
// GET /staff/actor/:id/health-record
exports.staffRouter.get('/staff/actor/:id/health-record', async (req, res, next) => {
    const requesterProfile = res.locals.requesterProfile;
    if (!requesterProfile || !(0, helpers_1.canUseStaffGateway)(requesterProfile)) {
        next(new Error('UNAUTHORIZED'));
        return;
    }
    try {
        const actorId = req.params.id;
        const productionId = typeof req.query.productionId === 'string' ? req.query.productionId.trim() : '';
        const allowed = requesterProfile.role === 'admin'
            ? await (0, helpers_1.canAccessActor)(requesterProfile, actorId)
            : await (0, helpers_1.canAccessActorInProduction)(requesterProfile, actorId, productionId);
        if (!allowed) {
            const err = new Error('FORBIDDEN');
            err.status = 403;
            next(err);
            return;
        }
        const viewPath = requesterProfile.role === 'admin'
            ? `actor_health_admin_views/${actorId}`
            : `actor_health_shared_views/${actorId}`;
        const snap = await (0, helpers_1.db)().doc(viewPath).get();
        const rawRecord = snap.exists ? snap.data() || {} : null;
        const record = rawRecord && requesterProfile.role !== 'admin'
            ? Object.assign(Object.assign({}, rawRecord), { productionIds: [productionId], healthEvents: (0, helpers_1.toRecordList)(rawRecord.healthEvents)
                    .filter((event) => event.productionId === productionId) }) : rawRecord;
        res.json({
            actor_id: actorId,
            record,
            health_summary: (0, scienceEngine_1.summarizeHealthRecord)(record),
        });
    }
    catch (_a) {
        next(new Error('Internal Server Error'));
    }
});
// PUT /staff/actor/:id/health-record
exports.staffRouter.put('/staff/actor/:id/health-record', async (req, res, next) => {
    var _a;
    const requesterProfile = res.locals.requesterProfile;
    if (!requesterProfile || !(0, helpers_1.canUseStaffGateway)(requesterProfile)) {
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
        if (!(await (0, helpers_1.canAccessActor)(requesterProfile, actorId))) {
            const err = new Error('FORBIDDEN');
            err.status = 403;
            next(err);
            return;
        }
        const actorSnap = await (0, helpers_1.db)().doc(`users/${actorId}`).get();
        const actorProductionIds = (0, helpers_1.toStringList)((_a = actorSnap.data()) === null || _a === void 0 ? void 0 : _a.productionIds);
        const productionIds = (0, helpers_1.toStringList)(req.body.productionIds).length > 0
            ? (0, helpers_1.toStringList)(req.body.productionIds).filter((productionId) => actorProductionIds.includes(productionId))
            : actorProductionIds;
        const privateRef = (0, helpers_1.db)().doc(`actor_health_records/${actorId}`);
        const existingSnap = await privateRef.get();
        const existing = existingSnap.exists ? existingSnap.data() || {} : {};
        const record = Object.assign(Object.assign({}, (0, healthRecord_1.sanitizeHealthRecordBody)(Object.assign(Object.assign({}, req.body), { baseline: existing.baseline || {}, sharingConsent: existing.sharingConsent || {}, healthEvents: existing.healthEvents || [] }), actorId, productionIds)), { updatedAt: firestore_1.FieldValue.serverTimestamp(), updatedBy: requesterProfile.uid });
        const batch = (0, helpers_1.db)().batch();
        batch.set(privateRef, record, { merge: false });
        batch.set((0, helpers_1.db)().doc(`actor_health_shared_views/${actorId}`), (0, healthRecord_1.buildSharedHealthRecord)(record), { merge: false });
        batch.set((0, helpers_1.db)().doc(`actor_health_admin_views/${actorId}`), (0, healthRecord_1.buildAdminHealthRecord)(record), { merge: false });
        await batch.commit();
        res.json({
            success: true,
            actor_id: actorId,
            health_summary: (0, scienceEngine_1.summarizeHealthRecord)(record),
        });
    }
    catch (_b) {
        next(new Error('Internal Server Error'));
    }
});
// GET /staff/roster
exports.staffRouter.get('/staff/roster', async (_req, res, next) => {
    const requesterProfile = res.locals.requesterProfile;
    if (!(0, helpers_1.canUseStaffGateway)(requesterProfile)) {
        next(new Error('UNAUTHORIZED'));
        return;
    }
    try {
        const isAdmin = (requesterProfile === null || requesterProfile === void 0 ? void 0 : requesterProfile.role) === 'admin';
        const allowedProductionIds = isAdmin
            ? null
            : Array.from(new Set((requesterProfile === null || requesterProfile === void 0 ? void 0 : requesterProfile.productionIds) || []));
        const productionDocs = isAdmin
            ? (await (0, helpers_1.db)().collection('productions').orderBy('createdAt', 'desc').limit(100).get()).docs
            : (await Promise.all((allowedProductionIds || []).map((productionId) => (0, helpers_1.db)().doc(`productions/${productionId}`).get()))).filter((snapshot) => snapshot.exists);
        const usersById = new Map();
        if (isAdmin) {
            const usersSnap = await (0, helpers_1.db)().collection('users').limit(500).get();
            usersSnap.docs.forEach((snapshot) => usersById.set(snapshot.id, snapshot.data()));
        }
        else {
            const userSnapshots = await Promise.all((allowedProductionIds || []).map((productionId) => (0, helpers_1.db)().collection('users')
                .where('productionIds', 'array-contains', productionId)
                .get()));
            userSnapshots.forEach((snapshot) => {
                snapshot.docs.forEach((userDoc) => usersById.set(userDoc.id, userDoc.data()));
            });
        }
        res.json({
            productions: productionDocs.map((snapshot) => {
                var _a, _b, _c, _d;
                const data = snapshot.data() || {};
                return {
                    id: snapshot.id,
                    title: typeof data.title === 'string' ? data.title : snapshot.id,
                    status: typeof data.status === 'string' ? data.status : 'active',
                    createdAt: ((_d = (_b = (_a = data.createdAt) === null || _a === void 0 ? void 0 : _a.toDate) === null || _b === void 0 ? void 0 : (_c = _b.call(_a)).toISOString) === null || _d === void 0 ? void 0 : _d.call(_c)) || null,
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
                productionIds: (0, helpers_1.toStringList)(data.productionIds),
            })),
        });
    }
    catch (_a) {
        console.error('Failed to load staff roster.');
        next(new Error('Internal Server Error'));
    }
});
// GET /staff/productions
exports.staffRouter.get('/staff/productions', async (_req, res, next) => {
    const requesterProfile = res.locals.requesterProfile;
    if (!requesterProfile || !(0, helpers_1.canUseStaffGateway)(requesterProfile)) {
        next(new Error('UNAUTHORIZED'));
        return;
    }
    try {
        const productionDocs = requesterProfile.role === 'admin'
            ? (await (0, helpers_1.db)().collection('productions').orderBy('createdAt', 'desc').limit(100).get()).docs
            : await Promise.all(Array.from(new Set(requesterProfile.productionIds))
                .slice(0, 100)
                .map((productionId) => (0, helpers_1.db)().doc(`productions/${productionId}`).get()));
        res.json({
            productions: productionDocs
                .filter((snapshot) => snapshot.exists)
                .map((snapshot) => {
                var _a, _b, _c, _d;
                const data = snapshot.data() || {};
                return {
                    id: snapshot.id,
                    title: typeof data.title === 'string' ? data.title : snapshot.id,
                    status: typeof data.status === 'string' ? data.status : 'active',
                    createdAt: ((_d = (_b = (_a = data.createdAt) === null || _a === void 0 ? void 0 : _a.toDate) === null || _b === void 0 ? void 0 : (_c = _b.call(_a)).toISOString) === null || _d === void 0 ? void 0 : _d.call(_c)) || null,
                };
            })
                .filter((production) => production.status !== 'archived')
                .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || ''))),
        });
    }
    catch (_a) {
        console.error('Failed to load TEAM CHIU productions.');
        next(new Error('Internal Server Error'));
    }
});
// POST /staff/users/:uid/status
exports.staffRouter.post('/staff/users/:uid/status', async (req, res, next) => {
    var _a, _b, _c;
    const requesterProfile = res.locals.requesterProfile;
    if (!(0, helpers_1.canUseStaffGateway)(requesterProfile)) {
        next((0, helpers_1.apiError)('FORBIDDEN', 403));
        return;
    }
    const targetUid = String(req.params.uid || '').trim();
    const status = ((_a = req.body) === null || _a === void 0 ? void 0 : _a.status) === 'approved' || ((_b = req.body) === null || _b === void 0 ? void 0 : _b.status) === 'rejected'
        ? req.body.status
        : null;
    const productionId = typeof ((_c = req.body) === null || _c === void 0 ? void 0 : _c.productionId) === 'string'
        ? req.body.productionId.trim()
        : '';
    if (!targetUid || !status) {
        next((0, helpers_1.apiError)('INVALID_USER_STATUS', 400));
        return;
    }
    if (targetUid === (requesterProfile === null || requesterProfile === void 0 ? void 0 : requesterProfile.uid)) {
        next((0, helpers_1.apiError)('CANNOT_CHANGE_OWN_STATUS', 403));
        return;
    }
    try {
        const targetRef = (0, helpers_1.db)().doc(`users/${targetUid}`);
        const targetSnap = await targetRef.get();
        if (!targetSnap.exists) {
            next((0, helpers_1.apiError)('USER_NOT_FOUND', 404));
            return;
        }
        const target = targetSnap.data() || {};
        const targetRole = typeof target.role === 'string' ? target.role : 'actor';
        const requestedRole = target.requestedRole === 'staff' ? 'staff' : 'actor';
        const currentProductionIds = (0, helpers_1.toStringList)(target.productionIds);
        if (targetRole === 'admin') {
            next((0, helpers_1.apiError)('ADMIN_STATUS_REQUIRES_SEPARATE_GOVERNANCE', 403));
            return;
        }
        const isAdmin = (requesterProfile === null || requesterProfile === void 0 ? void 0 : requesterProfile.role) === 'admin';
        if (!isAdmin) {
            const sharedProductions = currentProductionIds.filter((id) => requesterProfile === null || requesterProfile === void 0 ? void 0 : requesterProfile.productionIds.includes(id));
            if (targetRole !== 'actor' || requestedRole !== 'actor' || target.status !== 'pending' || sharedProductions.length === 0) {
                next((0, helpers_1.apiError)('FORBIDDEN', 403));
                return;
            }
            if (productionId && !sharedProductions.includes(productionId)) {
                next((0, helpers_1.apiError)('FORBIDDEN', 403));
                return;
            }
        }
        if (isAdmin && target.status === 'approved' && status === 'rejected' && !(res.locals.authTime && Math.floor(Date.now() / 1000) - res.locals.authTime <= 10 * 60)) {
            next((0, helpers_1.apiError)('REAUTH_REQUIRED', 401));
            return;
        }
        const nextProductionId = productionId || currentProductionIds[0] || '';
        if (status === 'approved' && !nextProductionId) {
            next((0, helpers_1.apiError)('PRODUCTION_REQUIRED', 400));
            return;
        }
        if (nextProductionId) {
            const productionSnap = await (0, helpers_1.db)().doc(`productions/${nextProductionId}`).get();
            if (!productionSnap.exists) {
                next((0, helpers_1.apiError)('PRODUCTION_NOT_FOUND', 404));
                return;
            }
        }
        const nextProductionIds = status === 'approved'
            ? (target.status === 'pending'
                ? [nextProductionId]
                : Array.from(new Set([...currentProductionIds, nextProductionId].filter(Boolean))))
            : currentProductionIds;
        const batch = (0, helpers_1.db)().batch();
        batch.update(targetRef, Object.assign(Object.assign({ status }, (status === 'approved' ? {
            role: isAdmin ? requestedRole : 'actor',
            productionIds: nextProductionIds,
            activeProductionId: target.status === 'pending'
                ? nextProductionId
                : (currentProductionIds.includes(target.activeProductionId) ? target.activeProductionId : nextProductionId),
        } : {})), { updatedAt: firestore_1.FieldValue.serverTimestamp() }));
        const auditRef = (0, helpers_1.db)().collection('admin_audit_logs').doc();
        batch.set(auditRef, (0, middleware_1.auditLogData)(res, `user.status.${status}`, 'user', targetUid, {
            productionId: nextProductionId || null,
            previousStatus: typeof target.status === 'string' ? target.status : null,
            requestedRole,
            grantedRole: status === 'approved' ? (isAdmin ? requestedRole : 'actor') : null,
        }));
        await batch.commit();
        res.json({ ok: true });
    }
    catch (error) {
        console.error('Failed to update user status.');
        next(error);
    }
});
// GET /staff/production/:productionId/checkins
exports.staffRouter.get('/staff/production/:productionId/checkins', async (req, res, next) => {
    const role = res.locals.role;
    const requesterProfile = res.locals.requesterProfile;
    const productionId = req.params.productionId;
    if (!(0, helpers_1.canUseStaffGateway)(requesterProfile)) {
        next(new Error('UNAUTHORIZED'));
        return;
    }
    if (!(await (0, helpers_1.canAccessProduction)(requesterProfile, productionId))) {
        const err = new Error('FORBIDDEN');
        err.status = 403;
        next(err);
        return;
    }
    try {
        const snap = await (0, helpers_1.db)().collection('checkins')
            .where('productionId', '==', productionId)
            .orderBy('createdAt', 'desc')
            .limit(150)
            .get();
        const usersSnap = await (0, helpers_1.db)().collection('users')
            .where('role', '==', 'actor')
            .where('status', '==', 'approved')
            .where('productionIds', 'array-contains', productionId)
            .get();
        const usersMap = new Map();
        usersSnap.docs.forEach((uDoc) => {
            usersMap.set(uDoc.id, uDoc.data());
        });
        const latestByUser = new Map();
        const historyByUser = new Map();
        snap.docs.forEach((docSnap) => {
            var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s, _t, _u, _v, _w, _x, _y, _z, _0, _1, _2, _3, _4, _5, _6, _7, _8, _9, _10, _11, _12, _13, _14, _15;
            const data = docSnap.data();
            const userId = data.userId;
            if (!userId)
                return;
            const history = (_a = historyByUser.get(userId)) !== null && _a !== void 0 ? _a : [];
            history.push(data);
            historyByUser.set(userId, history);
            if (latestByUser.has(userId))
                return;
            const lastCheckinISO = data.createdAt ? new Date(data.createdAt.toMillis()).toISOString() : null;
            const userProfile = usersMap.get(userId) || {};
            if (userProfile.role !== 'actor')
                return;
            const privacySettings = (userProfile.privacySettings && typeof userProfile.privacySettings === 'object'
                ? userProfile.privacySettings
                : {
                    shareDetailedPain: false,
                    shareCoachingMessage: false,
                });
            const privilegedRole = role === 'trainer' || role === 'admin';
            const shareDetailedPain = privilegedRole && privacySettings.shareDetailedPain === true;
            const shareCoachingMessage = privilegedRole && privacySettings.shareCoachingMessage === true;
            const item = {
                actor_id: userId,
                actor_code: `ACT_${userId.slice(0, 6).toUpperCase()}`,
                actor_name: typeof userProfile.displayName === 'string' ? userProfile.displayName : '',
                actor_email: privilegedRole && typeof userProfile.email === 'string' ? userProfile.email : '',
                photo_url: '',
                status: ((_b = data.metrics) === null || _b === void 0 ? void 0 : _b.status) || 'MISSING',
                scores: data.metrics ? {
                    sleep: Math.round((_f = (_d = (_c = data.metrics.subscores) === null || _c === void 0 ? void 0 : _c.sleepRecovery) !== null && _d !== void 0 ? _d : (_e = data.metrics.labels) === null || _e === void 0 ? void 0 : _e.sleep) !== null && _f !== void 0 ? _f : 0),
                    recovery: Math.round((_g = data.metrics.readiness) !== null && _g !== void 0 ? _g : 0),
                    strain: Math.round((_j = (_h = data.metrics.labels) === null || _h === void 0 ? void 0 : _h.load) !== null && _j !== void 0 ? _j : 0)
                } : null,
                last_checkin: lastCheckinISO,
                metrics: data.metrics ? {
                    readiness: Math.round((_k = data.metrics.readiness) !== null && _k !== void 0 ? _k : 0),
                    scene_risk: Math.round((_l = data.metrics.sceneRisk) !== null && _l !== void 0 ? _l : 0),
                    scene_strain: Number((_m = data.metrics.sceneStrain) !== null && _m !== void 0 ? _m : 0),
                    confidence: Math.round((_o = data.metrics.confidence) !== null && _o !== void 0 ? _o : 0),
                    action_level: data.metrics.actionLevel || 'Green',
                    subscores: {
                        sleep_recovery: Math.round((_s = (_q = (_p = data.metrics.subscores) === null || _p === void 0 ? void 0 : _p.sleepRecovery) !== null && _q !== void 0 ? _q : (_r = data.metrics.labels) === null || _r === void 0 ? void 0 : _r.sleep) !== null && _s !== void 0 ? _s : 0),
                        body_readiness: Math.round((_v = (_u = (_t = data.metrics.subscores) === null || _t === void 0 ? void 0 : _t.bodyReadiness) !== null && _u !== void 0 ? _u : data.metrics.readiness) !== null && _v !== void 0 ? _v : 0),
                        mental_readiness: Math.round((_y = (_x = (_w = data.metrics.subscores) === null || _w === void 0 ? void 0 : _w.mentalReadiness) !== null && _x !== void 0 ? _x : data.metrics.readiness) !== null && _y !== void 0 ? _y : 0),
                        strain_reserve: Math.round((_0 = (_z = data.metrics.subscores) === null || _z === void 0 ? void 0 : _z.strainReserve) !== null && _0 !== void 0 ? _0 : 0),
                        scene_tolerance: Math.round((_3 = (_2 = (_1 = data.metrics.subscores) === null || _1 === void 0 ? void 0 : _1.sceneTolerance) !== null && _2 !== void 0 ? _2 : data.metrics.readiness) !== null && _3 !== void 0 ? _3 : 0),
                    },
                    burden: {
                        fatigue: Math.round((_5 = (_4 = data.metrics.burden) === null || _4 === void 0 ? void 0 : _4.fatigue) !== null && _5 !== void 0 ? _5 : 0),
                        pain: shareDetailedPain ? Math.round((_7 = (_6 = data.metrics.burden) === null || _6 === void 0 ? void 0 : _6.pain) !== null && _7 !== void 0 ? _7 : 0) : 0,
                        mental: privilegedRole ? Math.round((_9 = (_8 = data.metrics.burden) === null || _8 === void 0 ? void 0 : _8.mental) !== null && _9 !== void 0 ? _9 : 0) : 0,
                        illness: privilegedRole ? Math.round((_11 = (_10 = data.metrics.burden) === null || _10 === void 0 ? void 0 : _10.illness) !== null && _11 !== void 0 ? _11 : 0) : 0,
                        scene: Math.round((_13 = (_12 = data.metrics.burden) === null || _12 === void 0 ? void 0 : _12.scene) !== null && _13 !== void 0 ? _13 : 0),
                    },
                    risk_flags: privilegedRole && Array.isArray(data.metrics.riskFlags)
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
                    focus_area: typeof data.answers.focusArea === 'string'
                        ? data.answers.focusArea.trim().slice(0, 120) || 'General'
                        : 'General',
                    demanding_scene: data.answers.demandingScene || 'Standard',
                    pain_type: shareDetailedPain ? (data.answers.painType || 'none') : 'none',
                } : null,
            };
            if (role === 'trainer' || role === 'admin') {
                item.drivers_top3 = ((_14 = data.metrics) === null || _14 === void 0 ? void 0 : _14.drivers_top3) || [];
                item.context_sentence = shareCoachingMessage
                    ? (((_15 = data.metrics) === null || _15 === void 0 ? void 0 : _15.context_sentence) || '')
                    : '비공개 (미공유)';
            }
            latestByUser.set(userId, item);
        });
        usersMap.forEach((userProfile, userId) => {
            if (latestByUser.has(userId))
                return;
            const privilegedRole = role === 'trainer' || role === 'admin';
            latestByUser.set(userId, {
                actor_id: userId,
                actor_code: `ACT_${userId.slice(0, 6).toUpperCase()}`,
                actor_name: typeof userProfile.displayName === 'string' ? userProfile.displayName : '',
                actor_email: privilegedRole && typeof userProfile.email === 'string' ? userProfile.email : '',
                photo_url: '',
                status: 'MISSING',
                scores: null,
                last_checkin: null,
                metrics: null,
                answers: null,
                drivers_top3: [],
                context_sentence: '오늘 데일리 체크가 아직 없습니다.',
            });
        });
        const healthSnap = await (0, helpers_1.db)().collection('actor_health_shared_views')
            .where('productionIds', 'array-contains', productionId)
            .limit(200)
            .get();
        const healthByActor = new Map();
        healthSnap.docs.forEach((docSnap) => {
            const data = docSnap.data();
            const consent = data.sharingConsent || {};
            if (consent.healthDataConsent === true && consent.shareWorkSummaryWithStaff === true) {
                healthByActor.set(docSnap.id, (0, scienceEngine_1.summarizeHealthRecord)(Object.assign(Object.assign({}, data), { healthEvents: (0, helpers_1.toRecordList)(data.healthEvents)
                        .filter((event) => event.productionId === productionId) })));
            }
        });
        latestByUser.forEach((item, userId) => {
            var _a, _b;
            item.health_summary = (_a = healthByActor.get(userId)) !== null && _a !== void 0 ? _a : (0, scienceEngine_1.summarizeHealthRecord)(null);
            item.trend_summary = (0, scienceEngine_1.buildTrendSummary)((_b = historyByUser.get(userId)) !== null && _b !== void 0 ? _b : []);
        });
        res.json(Array.from(latestByUser.values()));
    }
    catch (_a) {
        console.error('Failed to get production checkins.');
        next(new Error('Internal Server Error'));
    }
});
//# sourceMappingURL=staff.js.map