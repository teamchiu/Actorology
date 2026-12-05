"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dailyCheckId = dailyCheckId;
exports.selectDailyCheck = selectDailyCheck;
function dailyCheckId(userId, productionId, date) {
    return `dc2:${encodeURIComponent(userId)}:${encodeURIComponent(productionId)}:${date}`;
}
function selectDailyCheck(scoped, legacy, userId, productionId, date) {
    const record = scoped !== null && scoped !== void 0 ? scoped : ((legacy === null || legacy === void 0 ? void 0 : legacy.productionId) === productionId ? legacy : undefined);
    if (record && (record.userId !== userId || record.productionId !== productionId ||
        record.date !== date || !record.metrics || record.metrics.date !== date)) {
        throw new Error('DAILY_CHECK_EXISTING_RECORD_INVALID');
    }
    return record;
}
//# sourceMappingURL=dailyCheckIdentity.js.map