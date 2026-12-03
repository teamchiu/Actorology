"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reconcileDailyCheckContention = reconcileDailyCheckContention;
const dailyCheckStorageMode_1 = require("./dailyCheckStorageMode");
const morningIntake_1 = require("./morningIntake");
function isObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}
// Only structured SDK ABORTED errors qualify; never classify by message text.
async function reconcileDailyCheckContention(transaction, readAuthority, mode, capable, actorId, productionId, date) {
    try {
        return await transaction();
    }
    catch (originalError) {
        const code = isObject(originalError) ? originalError.code : undefined;
        if (code !== 10 && code !== '10' && code !== 'ABORTED')
            throw originalError;
        try {
            // No retry transaction or write: the unchanged storage decision must
            // prove that one committed authority belongs to this exact identity.
            const [scoped, legacy] = await readAuthority();
            const decision = (0, dailyCheckStorageMode_1.decideDailyCheckStorage)(mode, capable, scoped, legacy, actorId, productionId, date);
            if (decision.kind !== 'existing')
                throw originalError;
            const record = decision.record;
            if (!isObject(record.answers) || !isObject(record.metrics))
                throw originalError;
            if (record.questionnaireVersion === morningIntake_1.MORNING_INTAKE_VERSION)
                (0, morningIntake_1.normalizeMorningAnswers)(record.answers);
            return { existing: record };
        }
        catch (_a) {
            // Missing, corrupt, ambiguous, disallowed or unreadable authority is
            // not success. Preserve the original sanitized server failure.
            throw originalError;
        }
    }
}
//# sourceMappingURL=dailyCheckContention.js.map