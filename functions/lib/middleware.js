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
exports.shouldRequireAppCheck = shouldRequireAppCheck;
exports.hasRecentAuthentication = hasRecentAuthentication;
exports.auditLogData = auditLogData;
exports.setupMiddleware = setupMiddleware;
exports.setupAppCheckMiddleware = setupAppCheckMiddleware;
exports.setupAuthMiddleware = setupAuthMiddleware;
exports.setupErrorHandler = setupErrorHandler;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const admin = __importStar(require("firebase-admin"));
const app_check_1 = require("firebase-admin/app-check");
const firestore_1 = require("firebase-admin/firestore");
const crypto_1 = require("crypto");
const helpers_1 = require("./helpers");
const featureGates_1 = require("./writePath/featureGates");
const pilotGate_1 = require("./pilotReadiness/pilotGate");
function shouldRequireAppCheck(env = process.env) {
    return env.REQUIRE_APP_CHECK === 'true' || env.FUNCTIONS_REQUIRE_APP_CHECK === 'true';
}
function hasRecentAuthentication(res, maxAgeSeconds = 10 * 60) {
    const authTime = Number(res.locals.authTime || 0);
    return authTime > 0 && Math.floor(Date.now() / 1000) - authTime <= maxAgeSeconds;
}
function auditLogData(res, action, targetType, targetId, details = {}) {
    return {
        actorUid: String(res.locals.uid || ''),
        actorRole: String(res.locals.role || ''),
        action,
        targetType,
        targetId,
        details,
        requestId: String(res.locals.requestId || ''),
        createdAt: firestore_1.FieldValue.serverTimestamp(),
    };
}
function setupMiddleware(app) {
    app.disable('x-powered-by');
    const allowedOrigins = new Set([
        'https://team-chiu-os.web.app',
        'https://team-chiu-os.firebaseapp.com',
        'http://127.0.0.1:5173',
        'http://localhost:5173',
    ]);
    app.use((0, cors_1.default)({
        origin(origin, callback) {
            if (!origin || allowedOrigins.has(origin))
                callback(null, true);
            else
                callback(new Error('CORS_ORIGIN_DENIED'));
        },
    }));
    app.use(express_1.default.json({ limit: '64kb' }));
    app.use((req, _res, next) => {
        if (req.url === '/api') {
            req.url = '/';
        }
        else if (req.url.startsWith('/api/')) {
            req.url = req.url.slice(4);
        }
        next();
    });
    app.use((_req, res, next) => {
        res.locals.requestId = (0, crypto_1.randomUUID)();
        next();
    });
}
function setupAppCheckMiddleware(app, dependencies = {}) {
    app.use(async (req, res, next) => {
        var _a, _b, _c;
        const env = process.env;
        const configuredValues = [env.REQUIRE_APP_CHECK, env.FUNCTIONS_REQUIRE_APP_CHECK]
            .filter((value) => value !== undefined);
        const malformedConfig = configuredValues.some((value) => value !== 'true' && value !== 'false') ||
            new Set(configuredValues).size > 1;
        const projectId = (0, featureGates_1.projectIdFrom)(env);
        const explicitEmulatorBypass = env.ACTOROLOGY_APP_CHECK_EMULATOR_BYPASS === 'true' &&
            env.ACTOROLOGY_PREPRODUCTION_TEST_MODE === 'true' &&
            Boolean(env.FIRESTORE_EMULATOR_HOST) &&
            (env.FUNCTIONS_EMULATOR === 'true' || Boolean(env.FIREBASE_EMULATOR_HUB)) &&
            /^demo-[A-Za-z0-9_-]+$/.test(projectId);
        const setOutcome = (outcome) => {
            res.locals.appCheckOutcome = outcome;
        };
        const verifyToken = (_a = dependencies.verifyToken) !== null && _a !== void 0 ? _a : ((token, options) => (0, app_check_1.getAppCheck)().verifyToken(token, options));
        const replayGate = (0, pilotGate_1.evaluatePilotOperationalGate)(env);
        const replayCandidatePath = req.method === 'POST' && req.path === '/me/daily-check';
        const rejectReplayCandidate = (status, code, outcome) => {
            setOutcome(outcome);
            res.status(status).json({
                error_code: code,
                message: code,
                request_id: String(res.locals.requestId || 'unknown'),
            });
        };
        if (req.method === 'OPTIONS') {
            setOutcome('NOT_EVALUATED');
            next();
            return;
        }
        if (replayCandidatePath && replayGate.localReplayTestEligible) {
            const appCheckToken = req.get('X-Firebase-AppCheck');
            if (!appCheckToken) {
                rejectReplayCandidate(401, 'APP_CHECK_TOKEN_MISSING', 'TOKEN_MISSING');
                return;
            }
            try {
                const verified = await verifyToken(appCheckToken, { consume: true });
                if (verified.alreadyConsumed === true) {
                    rejectReplayCandidate(401, 'APP_CHECK_REPLAY_REJECT', 'REPLAY_REJECTED');
                    return;
                }
                setOutcome('VERIFIED');
                next();
            }
            catch (error) {
                const code = typeof error === 'object' && error !== null && 'code' in error
                    ? String((_b = error.code) !== null && _b !== void 0 ? _b : '')
                    : '';
                if (/permission|iam|forbidden/i.test(code)) {
                    rejectReplayCandidate(503, 'APP_CHECK_CONSUMPTION_PERMISSION_DENIED', 'CONSUMPTION_PERMISSION_DENIED');
                }
                else if (/invalid|token-expired/i.test(code)) {
                    rejectReplayCandidate(401, 'APP_CHECK_TOKEN_INVALID', 'TOKEN_INVALID');
                }
                else {
                    rejectReplayCandidate(503, 'APP_CHECK_SERVICE_UNAVAILABLE', 'SERVICE_UNAVAILABLE');
                }
            }
            return;
        }
        if (explicitEmulatorBypass) {
            setOutcome('EMULATOR_BYPASS');
            next();
            return;
        }
        if (configuredValues.length === 0) {
            setOutcome('CONFIG_MISSING');
            next();
            return;
        }
        if (malformedConfig) {
            setOutcome('CONFIG_MALFORMED');
            next(new Error('UNAUTHORIZED'));
            return;
        }
        if (!shouldRequireAppCheck(env)) {
            setOutcome('ENFORCEMENT_DISABLED');
            next();
            return;
        }
        const appCheckToken = req.get('X-Firebase-AppCheck');
        if (!appCheckToken) {
            setOutcome('TOKEN_MISSING');
            next(new Error('UNAUTHORIZED'));
            return;
        }
        try {
            await verifyToken(appCheckToken);
            setOutcome('VERIFIED');
            next();
        }
        catch (error) {
            const code = typeof error === 'object' && error !== null && 'code' in error
                ? String((_c = error.code) !== null && _c !== void 0 ? _c : '')
                : '';
            setOutcome(code.includes('invalid') ? 'TOKEN_INVALID' : 'VERIFICATION_ERROR');
            console.error('App Check verification failed.');
            next(new Error('UNAUTHORIZED'));
        }
    });
}
function setupAuthMiddleware(app) {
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
            const requesterProfile = await (0, helpers_1.loadRequesterProfile)(decodedToken.uid, decodedToken.role);
            res.locals.role = requesterProfile.role;
            res.locals.requesterProfile = requesterProfile;
            next();
        }
        catch (_a) {
            console.error('Auth verification failed.');
            next(new Error('UNAUTHORIZED'));
        }
    });
}
function setupErrorHandler(app) {
    app.use('*', (_req, _res, next) => {
        const err = new Error('Not Found');
        err.status = 404;
        next(err);
    });
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    app.use((err, req, res, _next) => {
        let status = Number.isInteger(err.status) && err.status >= 400 && err.status <= 599
            ? err.status
            : 500;
        let errorCode = String(status);
        let publicMessage = status >= 500 ? 'INTERNAL_SERVER_ERROR' : 'REQUEST_FAILED';
        if (err.message === 'UNAUTHORIZED') {
            status = 401;
            errorCode = '401';
            publicMessage = 'UNAUTHORIZED';
        }
        else if (err.message === 'CONSENT_REQUIRED' ||
            err.message === 'CONSENT_VERSION_MISMATCH' ||
            err.message === 'CONSENT_INVALID') {
            status = 403;
            errorCode = err.message;
            publicMessage = err.message;
        }
        else if (err.status === 403 || err.message === 'FORBIDDEN') {
            status = 403;
            errorCode = '403';
            publicMessage = 'FORBIDDEN';
        }
        else if (err.status === 429 || err.message === 'TOO_MANY_REQUESTS') {
            status = 429;
            errorCode = '429';
            publicMessage = 'TOO_MANY_REQUESTS';
        }
        else if (err.status === 404 || err.message === 'Not Found') {
            status = 404;
            errorCode = '404';
            publicMessage = 'NOT_FOUND';
        }
        else if (err.message === 'REAUTH_REQUIRED') {
            status = 401;
            errorCode = 'REAUTH_REQUIRED';
            publicMessage = 'REAUTH_REQUIRED';
        }
        else if (err.message.startsWith('INVALID_') ||
            err.message === 'PRODUCTION_REQUIRED') {
            status = err.status || 400;
            errorCode = err.message;
            publicMessage = err.message;
        }
        else if (err.message === 'USER_NOT_FOUND' ||
            err.message === 'PRODUCTION_NOT_FOUND' ||
            err.message === 'PRODUCTION_ALREADY_EXISTS' ||
            err.message === 'CANNOT_CHANGE_OWN_STATUS' ||
            err.message === 'CANNOT_REMOVE_SELF' ||
            err.message === 'ADMIN_STATUS_REQUIRES_SEPARATE_GOVERNANCE') {
            status = err.status || 400;
            errorCode = err.message;
            publicMessage = err.message;
        }
        else if (err.message === 'GROWTH_CHECKIN_REQUIRED') {
            status = 409;
            errorCode = 'GROWTH_CHECKIN_REQUIRED';
            publicMessage = 'GROWTH_CHECKIN_REQUIRED';
        }
        else if (err.message === 'DAILY_CHECK_ALREADY_EXISTS') {
            status = 409;
            errorCode = 'DAILY_CHECK_ALREADY_EXISTS';
            publicMessage = 'DAILY_CHECK_ALREADY_EXISTS';
        }
        else if (err.message === 'DAILY_CHECK_LEGACY_IDENTITY_CONFLICT') {
            status = 422;
            errorCode = 'DAILY_CHECK_LEGACY_IDENTITY_CONFLICT';
            publicMessage = 'DAILY_CHECK_LEGACY_IDENTITY_CONFLICT';
        }
        else if (err.message === 'CLIENT_UPGRADE_REQUIRED') {
            // An older offline client retains its encrypted draft on 5xx. It must
            // never receive a success for a scoped record it cannot read.
            status = 503;
            errorCode = 'CLIENT_UPGRADE_REQUIRED';
            publicMessage = 'CLIENT_UPGRADE_REQUIRED';
        }
        else if (err.message.startsWith('INVALID_DAILY_CHECK_') || err.message.startsWith('INVALID_GROWTH_')) {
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
            message: publicMessage,
        };
        if (status >= 500) {
            console.error(JSON.stringify(Object.assign({ severity: 'ERROR' }, logPayload)));
        }
        else if (status === 401 || status === 403 || status === 429) {
            console.warn(JSON.stringify(Object.assign({ severity: 'WARNING' }, logPayload)));
        }
        res.status(status).json({
            error_code: errorCode,
            message: publicMessage,
            request_id: res.locals.requestId || 'unknown'
        });
    });
}
//# sourceMappingURL=middleware.js.map