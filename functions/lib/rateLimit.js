"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GROWTH_RATE_LIMIT = exports.HEALTH_RECORD_RATE_LIMIT = exports.DAILY_CHECK_RATE_LIMIT = exports.CHECK_EMAIL_ACCOUNT_RATE_LIMIT = exports.CHECK_EMAIL_IP_RATE_LIMIT = void 0;
exports.pruneExpiredRateLimits = pruneExpiredRateLimits;
exports.assertRateLimit = assertRateLimit;
const crypto_1 = require("crypto");
const firestore_1 = require("firebase-admin/firestore");
const helpers_1 = require("./helpers");
exports.CHECK_EMAIL_IP_RATE_LIMIT = {
    windowMs: 15 * 60 * 1000,
    maxRequests: 30,
    lockoutMs: 30 * 60 * 1000,
};
exports.CHECK_EMAIL_ACCOUNT_RATE_LIMIT = {
    windowMs: 60 * 60 * 1000,
    maxRequests: 8,
    lockoutMs: 30 * 60 * 1000,
};
exports.DAILY_CHECK_RATE_LIMIT = {
    windowMs: 60 * 60 * 1000,
    maxRequests: 12,
    lockoutMs: 15 * 60 * 1000,
};
exports.HEALTH_RECORD_RATE_LIMIT = {
    windowMs: 60 * 60 * 1000,
    maxRequests: 30,
    lockoutMs: 15 * 60 * 1000,
};
exports.GROWTH_RATE_LIMIT = {
    windowMs: 60 * 60 * 1000,
    maxRequests: 60,
    lockoutMs: 15 * 60 * 1000,
};
function stableHash(value) {
    return (0, crypto_1.createHash)('sha256').update(value).digest('hex').slice(0, 40);
}
function rateLimitError() {
    const err = new Error('TOO_MANY_REQUESTS');
    err.status = 429;
    return err;
}
async function pruneExpiredRateLimits() {
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    const expired = await (0, helpers_1.db)().collection('_rate_limits')
        .where('updatedAt', '<', firestore_1.FieldValue.serverTimestamp())
        .limit(20)
        .get();
    if (expired.empty)
        return;
    const batch = (0, helpers_1.db)().batch();
    expired.docs.forEach((doc) => {
        const data = doc.data();
        if (data.lockedUntil && data.lockedUntil < cutoff) {
            batch.delete(doc.ref);
        }
    });
    await batch.commit();
}
async function assertRateLimit(scope, rawKey, policy) {
    const now = Date.now();
    const key = stableHash(`${scope}:${rawKey}`);
    const ref = (0, helpers_1.db)().doc(`_rate_limits/${scope}_${key}`);
    const blocked = await (0, helpers_1.db)().runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        const data = snap.exists ? snap.data() || {} : {};
        const windowStart = typeof data.windowStart === 'number' ? data.windowStart : now;
        const count = typeof data.count === 'number' ? data.count : 0;
        const lockedUntil = typeof data.lockedUntil === 'number' ? data.lockedUntil : 0;
        if (lockedUntil > now) {
            return true;
        }
        const windowExpired = now - windowStart >= policy.windowMs;
        const nextWindowStart = windowExpired ? now : windowStart;
        const nextCount = windowExpired ? 1 : count + 1;
        if (nextCount > policy.maxRequests) {
            tx.set(ref, {
                scope,
                windowStart: nextWindowStart,
                count: nextCount,
                lockedUntil: now + policy.lockoutMs,
                updatedAt: firestore_1.FieldValue.serverTimestamp(),
            }, { merge: true });
            return true;
        }
        tx.set(ref, {
            scope,
            windowStart: nextWindowStart,
            count: nextCount,
            lockedUntil: 0,
            updatedAt: firestore_1.FieldValue.serverTimestamp(),
        }, { merge: true });
        return false;
    });
    if (Math.random() < 0.02) {
        pruneExpiredRateLimits().catch(() => undefined);
    }
    if (blocked)
        throw rateLimitError();
}
//# sourceMappingURL=rateLimit.js.map