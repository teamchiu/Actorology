"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MORNING_INTAKE_VERSION = void 0;
exports.normalizeMorningAnswers = normalizeMorningAnswers;
const masterRegistry_generated_1 = require("./measurement/masterRegistry.generated");
exports.MORNING_INTAKE_VERSION = 'ASDC_MORNING_V1';
function invalid() {
    const error = new Error('INVALID_DAILY_CHECK_MORNING_INPUT');
    error.status = 422;
    throw error;
}
// Intake only: no score, diagnosis, body alias or independent notification event.
function normalizeMorningAnswers(raw) {
    var _a, _b, _c, _d, _e;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw))
        return invalid();
    const questions = masterRegistry_generated_1.masterRegistry.questions.filter(q => q.questionnaireVersion === 'ASDC-Q-0.1');
    const source = raw;
    const result = {};
    if (Object.keys(source).length > questions.length)
        return invalid();
    for (const [field, response] of Object.entries(source)) {
        const question = questions.find(q => q.fieldName === field);
        if (!question || !response || typeof response !== 'object' || Array.isArray(response))
            return invalid();
        const answer = response;
        if (answer.responseState === 'MISSING') {
            if (Object.keys(answer).sort().join(',') !== 'missingCode,responseState' ||
                typeof answer.missingCode !== 'string' || !question.missingCodes.includes(answer.missingCode))
                return invalid();
            result[field] = { responseState: 'MISSING', missingCode: answer.missingCode };
        }
        else if (answer.responseState === 'ANSWERED') {
            if (Object.keys(answer).sort().join(',') !== 'responseState,value')
                return invalid();
            const value = answer.value;
            if (question.responseType === 'MULTI_EVENT_CANDIDATE')
                return invalid(); // Approved dictionary is empty.
            if (question.responseType === 'OPTIONAL_TEXT') {
                if (typeof value !== 'string' || value.length > ((_a = question.max) !== null && _a !== void 0 ? _a : 500))
                    return invalid();
            }
            else if (question.responseType.startsWith('ENUM')) {
                if (typeof value !== 'string' || !((_b = question.anchors) === null || _b === void 0 ? void 0 : _b.some(anchor => anchor.value === value)))
                    return invalid();
            }
            else if (typeof value !== 'number' || !Number.isFinite(value) || !Number.isInteger(value) ||
                value < ((_c = question.min) !== null && _c !== void 0 ? _c : 0) || value > ((_d = question.max) !== null && _d !== void 0 ? _d : 10))
                return invalid();
            result[field] = { responseState: 'ANSWERED', value: value };
        }
        else
            return invalid();
    }
    for (const question of questions) {
        if (question.requiredForSubmission && !result[question.fieldName])
            return invalid();
    }
    const support = result.support_request_status;
    if ((support === null || support === void 0 ? void 0 : support.responseState) !== 'ANSWERED' || support.value !== 'YES') {
        for (const field of ['body_region_events', 'preferred_support_timing', 'support_request_note']) {
            if (((_e = result[field]) === null || _e === void 0 ? void 0 : _e.responseState) === 'ANSWERED')
                return invalid();
        }
    }
    return result;
}
//# sourceMappingURL=morningIntake.js.map