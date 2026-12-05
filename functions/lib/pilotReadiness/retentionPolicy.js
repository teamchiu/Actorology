"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RETENTION_EXCLUDED_CLASSES = exports.RETENTION_EXECUTION_ENABLED = exports.RETENTION_POLICY_VERSION = void 0;
exports.computeRetentionDeadline = computeRetentionDeadline;
exports.classifyRetentionRecord = classifyRetentionRecord;
exports.isRetentionEligible = isRetentionEligible;
exports.RETENTION_POLICY_VERSION = 'PROJECT-ACTIVE-PLUS-90-UTC-0.1';
exports.RETENTION_EXECUTION_ENABLED = false;
exports.RETENTION_EXCLUDED_CLASSES = [
    'CONSENT_EVIDENCE',
    'SECURITY_AUDIT_EVIDENCE',
    'LEGAL_CONTRACT_EVIDENCE',
    'DEIDENTIFIED_AGGREGATE',
    'FINAL_REPORT_ARTIFACT',
];
function validDate(value) {
    const date = value instanceof Date ? new Date(value.getTime()) : new Date(value);
    if (!Number.isFinite(date.getTime()))
        throw new Error('INVALID_RETENTION_DATE');
    return date;
}
function computeRetentionDeadline(endedAt) {
    const deadline = validDate(endedAt);
    deadline.setUTCDate(deadline.getUTCDate() + 90);
    return deadline.toISOString();
}
function classifyRetentionRecord(recordClass) {
    if (recordClass === 'RAW_DAILY_CHECK')
        return 'DELETE_CANDIDATE';
    if (exports.RETENTION_EXCLUDED_CLASSES.includes(recordClass))
        return 'EXCLUDED_PRESERVE';
    return 'OPERATOR_REVIEW_REQUIRED';
}
function isRetentionEligible(endedAt, asOf) {
    return validDate(asOf).getTime() >= validDate(computeRetentionDeadline(endedAt)).getTime();
}
//# sourceMappingURL=retentionPolicy.js.map