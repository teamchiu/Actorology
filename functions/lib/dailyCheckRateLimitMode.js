"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dailyCheckRateLimitMode = dailyCheckRateLimitMode;
// Server configuration only. Unknown/absent values keep the legacy protection.
function dailyCheckRateLimitMode(value = process.env.ACTOROLOGY_DAILY_CHECK_RATE_LIMIT_MODE) {
    return value === 'PILOT_IDEMPOTENT_ONLY' ? value : 'LEGACY_TRANSACTIONAL';
}
//# sourceMappingURL=dailyCheckRateLimitMode.js.map