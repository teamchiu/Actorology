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
Object.defineProperty(exports, "__esModule", { value: true });
exports.db = db;
exports.toStringList = toStringList;
exports.toRecordList = toRecordList;
exports.sanitizeHealthValue = sanitizeHealthValue;
exports.localDateStr = localDateStr;
exports.currentWeekStartKst = currentWeekStartKst;
exports.getClientIp = getClientIp;
exports.apiError = apiError;
exports.isApprovedAdmin = isApprovedAdmin;
exports.canUseStaffGateway = canUseStaffGateway;
exports.isNonActorRole = isNonActorRole;
exports.loadRequesterProfile = loadRequesterProfile;
exports.canAccessProduction = canAccessProduction;
exports.canAccessActor = canAccessActor;
exports.canAccessActorInProduction = canAccessActorInProduction;
const admin = __importStar(require("firebase-admin"));
function db() {
    return admin.firestore();
}
function toStringList(value) {
    return Array.isArray(value) ? value.filter((item) => typeof item === 'string') : [];
}
function toRecordList(value) {
    return Array.isArray(value) ? value.filter((item) => item && typeof item === 'object') : [];
}
function sanitizeHealthValue(value, depth = 0) {
    if (depth > 4)
        return undefined;
    if (typeof value === 'string')
        return value.trim().slice(0, 2000);
    if (typeof value === 'boolean')
        return value;
    if (typeof value === 'number')
        return Number.isFinite(value) ? value : 0;
    if (Array.isArray(value)) {
        return value.slice(0, 120)
            .map((item) => sanitizeHealthValue(item, depth + 1))
            .filter((item) => item !== undefined);
    }
    if (value && typeof value === 'object') {
        return Object.fromEntries(Object.entries(value)
            .filter(([key]) => /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(key))
            .slice(0, 50)
            .map(([key, item]) => [key, sanitizeHealthValue(item, depth + 1)])
            .filter(([, item]) => item !== undefined));
    }
    return undefined;
}
function localDateStr(date = new Date()) {
    const kst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
    return kst.toISOString().slice(0, 10);
}
function currentWeekStartKst(date = new Date()) {
    const today = localDateStr(date);
    const day = new Date(`${today}T00:00:00.000Z`);
    const daysSinceMonday = (day.getUTCDay() + 6) % 7;
    day.setUTCDate(day.getUTCDate() - daysSinceMonday);
    return day.toISOString().slice(0, 10);
}
function getClientIp(req) {
    var _a;
    return req.ip || ((_a = req.socket) === null || _a === void 0 ? void 0 : _a.remoteAddress) || 'unknown';
}
function apiError(message, status) {
    const error = new Error(message);
    error.status = status;
    return error;
}
function isApprovedAdmin(profile) {
    return (profile === null || profile === void 0 ? void 0 : profile.role) === 'admin' && profile.status === 'approved';
}
function canUseStaffGateway(profile) {
    return !!profile &&
        (profile.role === 'staff' || profile.role === 'trainer' || profile.role === 'admin') &&
        profile.status === 'approved';
}
function isNonActorRole(profile) {
    return (profile === null || profile === void 0 ? void 0 : profile.role) === 'staff' || (profile === null || profile === void 0 ? void 0 : profile.role) === 'trainer' || (profile === null || profile === void 0 ? void 0 : profile.role) === 'admin';
}
async function loadRequesterProfile(uid, claimRole) {
    const snap = await db().doc(`users/${uid}`).get();
    const data = snap.exists ? snap.data() || {} : {};
    const profileRole = data.role;
    const role = profileRole === 'admin' || profileRole === 'trainer' || profileRole === 'staff' || profileRole === 'actor'
        ? profileRole
        : (claimRole === 'admin' || claimRole === 'trainer' || claimRole === 'staff' || claimRole === 'actor' ? claimRole : null);
    return {
        uid,
        role,
        status: typeof data.status === 'string' ? data.status : null,
        productionIds: toStringList(data.productionIds),
    };
}
async function canAccessProduction(profile, productionId) {
    var _a;
    if (!profile || !canUseStaffGateway(profile))
        return false;
    if (!productionId)
        return false;
    if (profile.role !== 'admin' && !profile.productionIds.includes(productionId))
        return false;
    const productionSnap = await db().doc(`productions/${productionId}`).get();
    return productionSnap.exists && ((_a = productionSnap.data()) === null || _a === void 0 ? void 0 : _a.status) !== 'archived';
}
async function canAccessActor(profile, actorId) {
    var _a;
    if (!canUseStaffGateway(profile))
        return false;
    if ((profile === null || profile === void 0 ? void 0 : profile.role) === 'admin')
        return true;
    const actorSnap = await db().doc(`users/${actorId}`).get();
    if (!actorSnap.exists)
        return false;
    const actorProductionIds = toStringList((_a = actorSnap.data()) === null || _a === void 0 ? void 0 : _a.productionIds);
    return actorProductionIds.some((productionId) => profile === null || profile === void 0 ? void 0 : profile.productionIds.includes(productionId));
}
async function canAccessActorInProduction(profile, actorId, productionId) {
    var _a;
    if (!canUseStaffGateway(profile) || !productionId)
        return false;
    if (!(await canAccessProduction(profile, productionId)))
        return false;
    const actorSnap = await db().doc(`users/${actorId}`).get();
    if (!actorSnap.exists)
        return false;
    return toStringList((_a = actorSnap.data()) === null || _a === void 0 ? void 0 : _a.productionIds).includes(productionId);
}
//# sourceMappingURL=helpers.js.map