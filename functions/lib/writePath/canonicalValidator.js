"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateCanonicalSubmission = validateCanonicalSubmission;
const crypto_1 = require("crypto");
const masterRegistry_generated_1 = require("../measurement/masterRegistry.generated");
const topLevelKeys = new Set(['kind', 'contractId', 'contractVersion', 'registryVersion', 'submissionId', 'requestedProjectId', 'productionDayKey', 'questionnaireVersion', 'idempotencyKey', 'clientSubmittedAt', 'responses', 'bodyRegionEvents']);
const answeredKeys = new Set(['questionId', 'fieldName', 'responseState', 'value']);
const missingKeys = new Set(['questionId', 'fieldName', 'responseState', 'missingCode']);
const bodyAnsweredKeys = new Set(['kind', 'eventId', 'questionId', 'fieldName', 'bodyRegionDictionaryVersion', 'responseState', 'regionCode', 'laterality']);
const bodyMissingKeys = new Set(['kind', 'eventId', 'questionId', 'fieldName', 'bodyRegionDictionaryVersion', 'responseState', 'missingCode']);
const forbiddenKeys = new Set([
    'actorId', 'actorUid', 'authenticatedActorId', 'authUid', 'projectId', 'verifiedProjectId', 'role', 'email', 'phone', 'displayName',
    'consentAccepted', 'consentVerified', 'membershipVerified', 'receivedAt', 'serverTimestamp', 'recordId', 'identitySource',
    'authenticationVerified', 'actorRoleVerified', 'approvalStatusVerified', 'projectMembershipVerified', 'serviceConsentVerified',
    'serviceConsentVersion', 'verificationPerformedAt', 'serverVerification', 'staffProcessingState', 'assigned', 'acknowledged',
    'contacted', 'completed', 'productionReadable', 'score', 'readiness', 'readinessScore', 'recoveryScore', 'risk', 'riskScore',
    'sceneRisk', 'sceneStrain', 'injuryRisk', 'injuryProbability', 'prediction', 'forecast', 'fitToShoot', 'shootingClearance',
    'status', 'statusColor', 'actionLevel', 'actorRanking', 'composite', 'metrics', 'subscores', 'diagnosis', 'disease', 'treatment',
    'shootingEligibility', 'medicalClearance',
]);
const supportFields = new Set(['support_request_status', 'preferred_support_timing', 'support_request_note']);
const localId = /^[A-Za-z0-9][A-Za-z0-9_-]{2,127}$/;
const idempotencyKey = /^[A-Za-z0-9][A-Za-z0-9._:-]{15,127}$/;
const dayKey = /^\d{4}-\d{2}-\d{2}$/;
const questions = new Map(masterRegistry_generated_1.masterRegistry.questions.map(question => [question.questionId, question]));
function isObject(value) {
    return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}
function unknownKeys(value, allowed) {
    return Object.keys(value).filter(key => !allowed.has(key));
}
function collectForbidden(value, path = '$', issues = []) {
    if (Array.isArray(value))
        value.forEach((item, index) => collectForbidden(item, `${path}[${index}]`, issues));
    else if (isObject(value))
        for (const [key, item] of Object.entries(value)) {
            if (forbiddenKeys.has(key))
                issues.push(`CLIENT_SERVER_FIELD_FORBIDDEN:${path}.${key}`);
            collectForbidden(item, `${path}.${key}`, issues);
        }
    return issues;
}
function stable(value) {
    if (Array.isArray(value))
        return `[${value.map(stable).join(',')}]`;
    if (isObject(value))
        return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${stable(value[key])}`).join(',')}}`;
    return JSON.stringify(value);
}
function validAnsweredValue(value, question) {
    var _a, _b;
    if (question.responseType === 'INTEGER_MINUTES' || question.responseType === 'ORDINAL_1_5_CANDIDATE' || question.responseType === 'NUMERIC_RATING_0_10') {
        return typeof value === 'number' && Number.isFinite(value) && Number.isInteger(value) &&
            (question.min === undefined || value >= question.min) &&
            (question.max === undefined || value <= question.max);
    }
    if (question.responseType === 'ENUM' || question.responseType === 'ENUM_CANDIDATE') {
        return ((_a = question.anchors) === null || _a === void 0 ? void 0 : _a.some(anchor => anchor.value === value)) === true;
    }
    return question.responseType === 'OPTIONAL_TEXT' && typeof value === 'string' && value.length > 0 && value.length <= ((_b = question.max) !== null && _b !== void 0 ? _b : 500);
}
function validateCanonicalSubmission(value) {
    var _a;
    if (Buffer.byteLength(stable(value), 'utf8') > 64 * 1024) {
        return { ok: false, code: 'CANONICAL_PAYLOAD_TOO_LARGE', issues: ['CANONICAL_PAYLOAD_TOO_LARGE:$'] };
    }
    const issues = collectForbidden(value);
    if (!isObject(value))
        return { ok: false, code: 'CANONICAL_VALIDATION_FAILED', issues: ['SCHEMA_TYPE_INVALID:$'] };
    for (const key of unknownKeys(value, topLevelKeys))
        issues.push(`UNKNOWN_PROPERTY:$.${key}`);
    const required = ['kind', 'contractId', 'contractVersion', 'registryVersion', 'submissionId', 'requestedProjectId', 'productionDayKey', 'questionnaireVersion', 'idempotencyKey', 'clientSubmittedAt', 'responses'];
    for (const key of required)
        if (!(key in value))
            issues.push(`REQUIRED_FIELD_MISSING:$.${key}`);
    if (value.kind !== 'CLIENT_SUBMISSION')
        issues.push('SCHEMA_CONST_INVALID:$.kind');
    if (value.contractId !== 'ACRDC-001')
        issues.push('CONTRACT_ID_INVALID:$.contractId');
    if (value.contractVersion !== 'ACRDC-0.1-DRAFT')
        issues.push('CONTRACT_VERSION_INVALID:$.contractVersion');
    if (value.registryVersion !== 'AMR-1.0-DRAFT')
        issues.push('REGISTRY_VERSION_INVALID:$.registryVersion');
    if (typeof value.submissionId !== 'string' || !localId.test(value.submissionId))
        issues.push('SUBMISSION_ID_INVALID:$.submissionId');
    if (typeof value.requestedProjectId !== 'string' || !localId.test(value.requestedProjectId))
        issues.push('PROJECT_ID_INVALID:$.requestedProjectId');
    if (typeof value.productionDayKey !== 'string' || !dayKey.test(value.productionDayKey))
        issues.push('PRODUCTION_DAY_INVALID:$.productionDayKey');
    if (value.questionnaireVersion !== 'ASDC-Q-0.1' && value.questionnaireVersion !== 'APEX-Q-0.1')
        issues.push('QUESTIONNAIRE_VERSION_INVALID:$.questionnaireVersion');
    if (typeof value.idempotencyKey !== 'string' || !idempotencyKey.test(value.idempotencyKey))
        issues.push('IDEMPOTENCY_KEY_INVALID:$.idempotencyKey');
    if (typeof value.clientSubmittedAt !== 'string' || Number.isNaN(Date.parse(value.clientSubmittedAt)))
        issues.push('CLIENT_SUBMITTED_AT_INVALID:$.clientSubmittedAt');
    if (!Array.isArray(value.responses) || value.responses.length < 1 || value.responses.length > 64)
        issues.push('RESPONSES_INVALID:$.responses');
    const seenQuestions = new Set();
    if (Array.isArray(value.responses))
        value.responses.forEach((response, index) => {
            const path = `$.responses[${index}]`;
            if (!isObject(response)) {
                issues.push(`SCHEMA_TYPE_INVALID:${path}`);
                return;
            }
            const state = response.responseState;
            const allowed = state === 'MISSING' ? missingKeys : answeredKeys;
            for (const key of unknownKeys(response, allowed))
                issues.push(`UNKNOWN_PROPERTY:${path}.${key}`);
            const questionId = typeof response.questionId === 'string' ? response.questionId : '';
            if (seenQuestions.has(questionId))
                issues.push(`DUPLICATE_RESPONSE:${path}.questionId`);
            seenQuestions.add(questionId);
            const question = questions.get(questionId);
            if (!question) {
                issues.push(`UNKNOWN_QUESTION:${path}.questionId`);
                return;
            }
            if (question.fieldName !== response.fieldName)
                issues.push(`QUESTION_FIELD_MISMATCH:${path}.fieldName`);
            if (question.questionnaireVersion !== value.questionnaireVersion)
                issues.push(`QUESTIONNAIRE_PAIR_MISMATCH:${path}.questionId`);
            if (question.operationalEvent || supportFields.has(String(response.fieldName)))
                issues.push(`SUPPORT_DEFERRED:${path}.fieldName`);
            if (questionId === 'ASDC-PHY-02')
                issues.push(`BODY_REGION_EVENT_REQUIRED:${path}`);
            if (state === 'ANSWERED') {
                if (!('value' in response) || 'missingCode' in response || !validAnsweredValue(response.value, question))
                    issues.push(`ANSWER_VALUE_INVALID:${path}`);
            }
            else if (state === 'MISSING') {
                if (!('missingCode' in response) || 'value' in response || typeof response.missingCode !== 'string' || !question.missingCodes.includes(response.missingCode))
                    issues.push(`MISSING_CODE_INVALID:${path}`);
            }
            else
                issues.push(`RESPONSE_STATE_INVALID:${path}.responseState`);
        });
    if (value.bodyRegionEvents !== undefined) {
        if (!Array.isArray(value.bodyRegionEvents) || value.bodyRegionEvents.length > 32)
            issues.push('BODY_REGION_EVENTS_INVALID:$.bodyRegionEvents');
        else {
            const seenEventIds = new Set();
            value.bodyRegionEvents.forEach((event, index) => {
                var _a;
                const path = `$.bodyRegionEvents[${index}]`;
                if (!isObject(event)) {
                    issues.push(`SCHEMA_TYPE_INVALID:${path}`);
                    return;
                }
                if (typeof event.eventId === 'string' && seenEventIds.has(event.eventId))
                    issues.push(`DUPLICATE_BODY_EVENT:${path}.eventId`);
                if (typeof event.eventId === 'string')
                    seenEventIds.add(event.eventId);
                const state = event.responseState;
                for (const key of unknownKeys(event, state === 'MISSING' ? bodyMissingKeys : bodyAnsweredKeys))
                    issues.push(`UNKNOWN_PROPERTY:${path}.${key}`);
                if (event.kind !== 'BODY_REGION_EVENT_DRAFT' || event.questionId !== 'ASDC-PHY-02' || event.fieldName !== 'body_region_events' || event.bodyRegionDictionaryVersion !== 'ABR-DICT-0.1')
                    issues.push(`BODY_REGION_CONTRACT_INVALID:${path}`);
                if (state === 'ANSWERED')
                    issues.push(`BODY_REGION_DICTIONARY_UNAVAILABLE:${path}.regionCode`);
                else if (state !== 'MISSING' || typeof event.missingCode !== 'string' || !((_a = questions.get('ASDC-PHY-02')) === null || _a === void 0 ? void 0 : _a.missingCodes.includes(event.missingCode)))
                    issues.push(`MISSING_CODE_INVALID:${path}`);
            });
        }
    }
    if (issues.length) {
        const code = issues.some(issue => issue.startsWith('BODY_REGION_DICTIONARY_UNAVAILABLE')) ? 'BODY_REGION_DICTIONARY_UNAVAILABLE' :
            issues.some(issue => issue.startsWith('SUPPORT_DEFERRED')) ? 'SUPPORT_DEFERRED' : 'CANONICAL_VALIDATION_FAILED';
        return { ok: false, code, issues: [...new Set(issues)] };
    }
    const submission = structuredClone(value);
    const logicalPayload = {
        requestedProjectId: submission.requestedProjectId,
        productionDayKey: submission.productionDayKey,
        questionnaireVersion: submission.questionnaireVersion,
        responses: submission.responses,
        bodyRegionEvents: (_a = submission.bodyRegionEvents) !== null && _a !== void 0 ? _a : [],
    };
    return { ok: true, submission, payloadHash: (0, crypto_1.createHash)('sha256').update(stable(logicalPayload)).digest('hex') };
}
//# sourceMappingURL=canonicalValidator.js.map