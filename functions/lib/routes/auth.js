"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authRouter = void 0;
const express_1 = require("express");
const helpers_1 = require("../helpers");
const rateLimit_1 = require("../rateLimit");
exports.authRouter = (0, express_1.Router)();
// Public liveness probe.
exports.authRouter.get('/healthz', (_req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json({
        status: 'ok',
        service: 'actorology-api',
        region: 'asia-northeast3',
        revision: process.env.K_REVISION || 'local',
    });
});
async function handleCheckEmail(req, res, next) {
    var _a;
    const email = typeof ((_a = req.body) === null || _a === void 0 ? void 0 : _a.email) === 'string' ? req.body.email : '';
    if (!email || !email.includes('@')) {
        res.status(400).json({ error_code: '400', message: 'Email is required' });
        return;
    }
    try {
        const normalizedEmail = email.trim().toLowerCase();
        await (0, rateLimit_1.assertRateLimit)('check_email_ip', (0, helpers_1.getClientIp)(req), rateLimit_1.CHECK_EMAIL_IP_RATE_LIMIT);
        await (0, rateLimit_1.assertRateLimit)('check_email_account', normalizedEmail, rateLimit_1.CHECK_EMAIL_ACCOUNT_RATE_LIMIT);
        res.json({ accepted: true });
    }
    catch (error) {
        if (error.status === 429) {
            next(error);
            return;
        }
        console.error('Error checking email registration status.');
        next(error);
    }
}
exports.authRouter.post('/auth/check-email', handleCheckEmail);
exports.authRouter.post('/api/auth/check-email', handleCheckEmail);
//# sourceMappingURL=auth.js.map