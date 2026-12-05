"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pilotRetentionJob = pilotRetentionJob;
const crypto_1 = require("crypto");
const retentionPolicy_1 = require("./retentionPolicy");
const hash = (value) => (0, crypto_1.createHash)('sha256').update(value).digest('hex');
function pilotRetentionJob(input) {
    var _a, _b;
    if (!/^[a-f0-9]{16,128}$/i.test(input.projectRefHash))
        throw new Error('INVALID_PROJECT_REFERENCE_HASH');
    if (input.records.some((record) => !/^[a-f0-9]{16,128}$/i.test(record.recordRefHash))) {
        throw new Error('INVALID_RECORD_REFERENCE_HASH');
    }
    const deadline = (0, retentionPolicy_1.computeRetentionDeadline)(input.endedAt);
    const eligible = (0, retentionPolicy_1.isRetentionEligible)(input.endedAt, input.asOf);
    const cursor = Math.max(0, Math.trunc((_a = input.cursor) !== null && _a !== void 0 ? _a : 0));
    const pageSize = Math.min(100, Math.max(1, Math.trunc((_b = input.pageSize) !== null && _b !== void 0 ? _b : 50)));
    const page = input.records.slice(cursor, cursor + pageSize).map((record) => (Object.assign(Object.assign({}, record), { classification: (0, retentionPolicy_1.classifyRetentionRecord)(record.recordClass) })));
    const counts = {
        deleteCandidate: eligible ? page.filter((record) => record.classification === 'DELETE_CANDIDATE').length : 0,
        excluded: page.filter((record) => record.classification === 'EXCLUDED_PRESERVE').length,
        operatorReview: page.filter((record) => record.classification === 'OPERATOR_REVIEW_REQUIRED').length,
    };
    const nextCursor = cursor + page.length < input.records.length ? cursor + page.length : null;
    const receiptCore = Object.assign({ policyVersion: retentionPolicy_1.RETENTION_POLICY_VERSION, runId: input.runId, projectRefHash: input.projectRefHash, deadline, asOf: new Date(input.asOf).toISOString(), eligible, executionEnabled: retentionPolicy_1.RETENTION_EXECUTION_ENABLED, executionRequested: input.executionRequested === true, operatorApprovalPresent: Boolean(input.operatorApprovalReference), cursor,
        nextCursor, candidateCount: page.length }, counts);
    return Object.freeze({
        mode: 'DRY_RUN_LOCAL_ONLY',
        action: input.executionRequested ? 'EXECUTION_DISABLED' : 'NO_DESTRUCTIVE_ACTION',
        records: Object.freeze(page),
        receipt: Object.freeze(Object.assign(Object.assign({}, receiptCore), { receiptHash: hash(JSON.stringify(receiptCore)) })),
    });
}
//# sourceMappingURL=retentionJob.js.map