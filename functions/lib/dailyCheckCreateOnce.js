"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pilotScopedCreateOnceEligible = pilotScopedCreateOnceEligible;
exports.assertExactDailyCheckAuthority = assertExactDailyCheckAuthority;
exports.createScopedDailyCheckOnce = createScopedDailyCheckOnce;
const dailyCheckRateLimitMode_1 = require("./dailyCheckRateLimitMode");
const dailyCheckStorageMode_1 = require("./dailyCheckStorageMode");
const morningIntake_1 = require("./morningIntake");
const scienceEngine_1 = require("./scienceEngine");
function isObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}
// No client capability or request hint participates in activation.
function pilotScopedCreateOnceEligible(mode) {
    return (0, dailyCheckRateLimitMode_1.dailyCheckRateLimitMode)() === 'PILOT_IDEMPOTENT_ONLY' && mode === 'SCOPED_DC2';
}
function assertExactDailyCheckAuthority(record, actorId, productionId, date) {
    if (record.userId !== actorId || record.productionId !== productionId || record.date !== date ||
        !isObject(record.answers) || !isObject(record.metrics) || record.metrics.date !== date ||
        record.computedBy !== 'server' || !record.createdAt || !record.updatedAt) {
        throw new Error('DAILY_CHECK_EXISTING_RECORD_INVALID');
    }
    if (record.questionnaireVersion === morningIntake_1.MORNING_INTAKE_VERSION) {
        if (record.registryVersion !== 'AMR-1.0-DRAFT' || record.metrics.questionnaireVersion !== morningIntake_1.MORNING_INTAKE_VERSION) {
            throw new Error('DAILY_CHECK_EXISTING_RECORD_INVALID');
        }
        (0, morningIntake_1.normalizeMorningAnswers)(record.answers);
    }
    else if (record.questionnaireVersion !== undefined ||
        Object.entries(scienceEngine_1.LEGACY_DAILY_CHECK_CONTRACT).some(([key, value]) => record[key] !== value)) {
        throw new Error('DAILY_CHECK_EXISTING_RECORD_INVALID');
    }
}
// One create-precondition write, never a write retry or transaction. Only a
// collision or structured uncertain result may reconcile against exact authority.
async function createScopedDailyCheckOnce(create, readAuthority, capable, actorId, productionId, date) {
    try {
        await create();
        return {};
    }
    catch (originalError) {
        const code = isObject(originalError) ? originalError.code : undefined;
        if (![6, '6', 'ALREADY_EXISTS', 14, '14', 'UNAVAILABLE', 4, '4', 'DEADLINE_EXCEEDED'].includes(code)) {
            throw originalError;
        }
        try {
            const [scoped, legacy] = await readAuthority();
            // A legacy record alone cannot prove the outcome of this scoped CREATE.
            if (!scoped)
                throw originalError;
            const decision = (0, dailyCheckStorageMode_1.decideDailyCheckStorage)('SCOPED_DC2', capable, scoped, legacy, actorId, productionId, date);
            if (decision.kind !== 'existing' || decision.record !== scoped)
                throw originalError;
            assertExactDailyCheckAuthority(scoped, actorId, productionId, date);
            return { existing: scoped };
        }
        catch (_a) {
            // Absence, read failure, corrupt/ambiguous authority: preserve failure.
            throw originalError;
        }
    }
}
//# sourceMappingURL=dailyCheckCreateOnce.js.map