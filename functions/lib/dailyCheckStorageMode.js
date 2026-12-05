"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SCOPED_DAILY_CHECK_CAPABILITY = void 0;
exports.dailyCheckStorageMode = dailyCheckStorageMode;
exports.hasScopedDailyCheckCapability = hasScopedDailyCheckCapability;
exports.decideDailyCheckStorage = decideDailyCheckStorage;
const dailyCheckIdentity_1 = require("./dailyCheckIdentity");
exports.SCOPED_DAILY_CHECK_CAPABILITY = 'daily_check_scoped_identity_v1';
// This is server-owned. An absent or unknown value never activates dc2 writes.
function dailyCheckStorageMode(value = process.env.ACTOROLOGY_DAILY_CHECK_STORAGE_MODE) {
    return value === 'SCOPED_DC2' || value === 'ROLLING_COMPAT' ? value : 'LEGACY_COMPAT';
}
function hasScopedDailyCheckCapability(value) {
    return value === exports.SCOPED_DAILY_CHECK_CAPABILITY;
}
function decideDailyCheckStorage(mode, capable, scoped, legacy, actorId, productionId, date) {
    // A damaged legacy slot is never mistaken for another production or migrated.
    if (legacy && (legacy.userId !== actorId || legacy.date !== date ||
        typeof legacy.productionId !== 'string' || !legacy.productionId ||
        !legacy.metrics || legacy.metrics.date !== date)) {
        throw new Error('DAILY_CHECK_EXISTING_RECORD_INVALID');
    }
    const selected = (0, dailyCheckIdentity_1.selectDailyCheck)(scoped, legacy, actorId, productionId, date);
    if (scoped && (legacy === null || legacy === void 0 ? void 0 : legacy.productionId) === productionId) {
        throw new Error('DAILY_CHECK_DUPLICATE_AUTHORITATIVE');
    }
    if (mode === 'SCOPED_DC2' && !capable)
        return { kind: 'reject', code: 'CLIENT_UPGRADE_REQUIRED' };
    if (scoped && !capable)
        return { kind: 'reject', code: 'CLIENT_UPGRADE_REQUIRED' };
    if (selected)
        return { kind: 'existing', record: selected };
    if (legacy) {
        if (mode === 'LEGACY_COMPAT')
            return { kind: 'reject', code: capable
                    ? 'DAILY_CHECK_LEGACY_IDENTITY_CONFLICT' : 'CLIENT_UPGRADE_REQUIRED' };
        return capable ? { kind: 'create', target: 'scoped' } : { kind: 'reject', code: 'CLIENT_UPGRADE_REQUIRED' };
    }
    if (mode === 'LEGACY_COMPAT' || (mode === 'ROLLING_COMPAT' && !capable)) {
        return { kind: 'create', target: 'legacy' };
    }
    return { kind: 'create', target: 'scoped' };
}
//# sourceMappingURL=dailyCheckStorageMode.js.map