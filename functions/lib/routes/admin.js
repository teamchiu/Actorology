"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminRouter = void 0;
const express_1 = require("express");
const firestore_1 = require("firebase-admin/firestore");
const helpers_1 = require("../helpers");
const middleware_1 = require("../middleware");
exports.adminRouter = (0, express_1.Router)();
// GET /admin/control-center
exports.adminRouter.get('/admin/control-center', async (_req, res, next) => {
    const requesterProfile = res.locals.requesterProfile;
    if (!(0, helpers_1.isApprovedAdmin)(requesterProfile)) {
        next((0, helpers_1.apiError)('FORBIDDEN', 403));
        return;
    }
    try {
        const [usersSnap, productionsSnap, auditSnap] = await Promise.all([
            (0, helpers_1.db)().collection('users').limit(500).get(),
            (0, helpers_1.db)().collection('productions').limit(200).get(),
            (0, helpers_1.db)().collection('admin_audit_logs').orderBy('createdAt', 'desc').limit(40).get(),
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
                var _a, _b, _c, _d;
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
                    createdAt: ((_d = (_b = (_a = data.createdAt) === null || _a === void 0 ? void 0 : _a.toDate) === null || _b === void 0 ? void 0 : (_c = _b.call(_a)).toISOString) === null || _d === void 0 ? void 0 : _d.call(_c)) || null,
                };
            }),
        });
    }
    catch (_a) {
        console.error('Failed to load admin control center.');
        next(new Error('Internal Server Error'));
    }
});
// POST /admin/users/:uid/production
exports.adminRouter.post('/admin/users/:uid/production', async (req, res, next) => {
    var _a, _b, _c;
    const requesterProfile = res.locals.requesterProfile;
    if (!(0, helpers_1.isApprovedAdmin)(requesterProfile)) {
        next((0, helpers_1.apiError)('FORBIDDEN', 403));
        return;
    }
    const targetUid = String(req.params.uid || '').trim();
    const productionId = typeof ((_a = req.body) === null || _a === void 0 ? void 0 : _a.productionId) === 'string' ? req.body.productionId.trim() : '';
    const action = ((_b = req.body) === null || _b === void 0 ? void 0 : _b.action) === 'add' || ((_c = req.body) === null || _c === void 0 ? void 0 : _c.action) === 'remove'
        ? req.body.action
        : null;
    if (!targetUid || !productionId || !action) {
        next((0, helpers_1.apiError)('INVALID_PRODUCTION_MEMBERSHIP', 400));
        return;
    }
    if (action === 'remove' && !(0, middleware_1.hasRecentAuthentication)(res)) {
        next((0, helpers_1.apiError)('REAUTH_REQUIRED', 401));
        return;
    }
    if (action === 'remove' && targetUid === (requesterProfile === null || requesterProfile === void 0 ? void 0 : requesterProfile.uid)) {
        next((0, helpers_1.apiError)('CANNOT_REMOVE_SELF', 403));
        return;
    }
    try {
        const [targetSnap, productionSnap] = await Promise.all([
            (0, helpers_1.db)().doc(`users/${targetUid}`).get(),
            (0, helpers_1.db)().doc(`productions/${productionId}`).get(),
        ]);
        if (!targetSnap.exists) {
            next((0, helpers_1.apiError)('USER_NOT_FOUND', 404));
            return;
        }
        if (!productionSnap.exists) {
            next((0, helpers_1.apiError)('PRODUCTION_NOT_FOUND', 404));
            return;
        }
        const target = targetSnap.data() || {};
        const currentProductionIds = (0, helpers_1.toStringList)(target.productionIds);
        const nextProductionIds = action === 'add'
            ? Array.from(new Set([...currentProductionIds, productionId]))
            : currentProductionIds.filter((id) => id !== productionId);
        const targetRef = targetSnap.ref;
        const batch = (0, helpers_1.db)().batch();
        batch.update(targetRef, Object.assign(Object.assign({ productionIds: nextProductionIds, activeProductionId: nextProductionIds.includes(target.activeProductionId)
                ? target.activeProductionId
                : nextProductionIds[0] || '' }, (action === 'add' ? { status: 'approved' } : {})), { updatedAt: firestore_1.FieldValue.serverTimestamp() }));
        batch.set((0, helpers_1.db)().collection('admin_audit_logs').doc(), (0, middleware_1.auditLogData)(res, `user.production.${action}`, 'user', targetUid, { productionId }));
        await batch.commit();
        res.json({ ok: true });
    }
    catch (error) {
        console.error('Failed to update production membership.');
        next(error);
    }
});
// POST /admin/productions
exports.adminRouter.post('/admin/productions', async (req, res, next) => {
    var _a, _b;
    const requesterProfile = res.locals.requesterProfile;
    if (!(0, helpers_1.isApprovedAdmin)(requesterProfile)) {
        next((0, helpers_1.apiError)('FORBIDDEN', 403));
        return;
    }
    const adminProfile = requesterProfile;
    const productionId = typeof ((_a = req.body) === null || _a === void 0 ? void 0 : _a.productionId) === 'string' ? req.body.productionId.trim() : '';
    const title = typeof ((_b = req.body) === null || _b === void 0 ? void 0 : _b.title) === 'string' ? req.body.title.trim() : '';
    if (!productionId || !title || productionId.length > 100 || title.length > 100 || /[/\\?*:"<>|]/.test(productionId)) {
        next((0, helpers_1.apiError)('INVALID_PRODUCTION', 400));
        return;
    }
    try {
        const productionRef = (0, helpers_1.db)().doc(`productions/${productionId}`);
        const existing = await productionRef.get();
        if (existing.exists) {
            next((0, helpers_1.apiError)('PRODUCTION_ALREADY_EXISTS', 409));
            return;
        }
        const batch = (0, helpers_1.db)().batch();
        batch.create(productionRef, {
            title,
            status: 'active',
            createdAt: firestore_1.FieldValue.serverTimestamp(),
            updatedAt: firestore_1.FieldValue.serverTimestamp(),
        });
        const adminRef = (0, helpers_1.db)().doc(`users/${adminProfile.uid}`);
        batch.update(adminRef, Object.assign(Object.assign({ productionIds: Array.from(new Set([...adminProfile.productionIds, productionId])) }, (adminProfile.productionIds.length === 0 ? { activeProductionId: productionId } : {})), { updatedAt: firestore_1.FieldValue.serverTimestamp() }));
        batch.set((0, helpers_1.db)().collection('admin_audit_logs').doc(), (0, middleware_1.auditLogData)(res, 'production.create', 'production', productionId, { title }));
        await batch.commit();
        res.status(201).json({ ok: true, productionId });
    }
    catch (error) {
        console.error('Failed to create production.');
        next(error);
    }
});
//# sourceMappingURL=admin.js.map