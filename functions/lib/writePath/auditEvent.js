"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildPrivacySafeWriteAuditEvent = buildPrivacySafeWriteAuditEvent;
exports.emitPrivacySafeWriteAudit = emitPrivacySafeWriteAudit;
const appCheckOutcomes = new Set([
    'NOT_EVALUATED', 'VERIFIED', 'EMULATOR_BYPASS', 'TOKEN_MISSING', 'TOKEN_INVALID',
    'VERIFICATION_ERROR', 'CONFIG_MISSING', 'CONFIG_MALFORMED', 'ENFORCEMENT_DISABLED',
]);
const environmentOutcomes = new Set([
    'NOT_EVALUATED', 'EMULATOR_ALLOWED', 'MISSING_ENVIRONMENT_BLOCKED',
    'UNKNOWN_ENVIRONMENT_BLOCKED', 'PRODUCTION_CANDIDATE_BLOCKED',
]);
const projectOutcomes = new Set([
    'NOT_EVALUATED', 'DEMO_PROJECT_ALLOWED', 'MISSING_PROJECT_BLOCKED',
    'PROJECT_MISMATCH_BLOCKED', 'PRODUCTION_PROJECT_UNRESOLVED',
]);
const featureOutcomes = new Set([
    'NOT_EVALUATED', 'DEFAULT_OFF', 'EMULATOR_CANDIDATE_ALLOWED', 'HARDENING_BLOCKED',
]);
function buildPrivacySafeWriteAuditEvent(input) {
    var _a, _b, _c, _d, _e, _f;
    return Object.assign(Object.assign(Object.assign(Object.assign({ contractVersion: 'ACRDC-0.1-DRAFT', questionnaireVersion: (_a = input.questionnaireVersion) !== null && _a !== void 0 ? _a : 'NOT_APPLICABLE', resultCode: (_b = input.resultCode) !== null && _b !== void 0 ? _b : 'NOT_ATTEMPTED', failureCode: (_c = input.failureCode) !== null && _c !== void 0 ? _c : null, retryCount: Number.isInteger(input.retryCount) && ((_d = input.retryCount) !== null && _d !== void 0 ? _d : 0) >= 0 ? input.retryCount : 0, idempotencyOutcome: (_e = input.idempotencyOutcome) !== null && _e !== void 0 ? _e : 'NOT_ATTEMPTED', emulatorGuardOutcome: (_f = input.emulatorGuardOutcome) !== null && _f !== void 0 ? _f : 'NOT_EVALUATED' }, (input.appCheckOutcome && appCheckOutcomes.has(input.appCheckOutcome)
        ? { appCheckOutcome: input.appCheckOutcome }
        : {})), (input.environmentGuardOutcome && environmentOutcomes.has(input.environmentGuardOutcome)
        ? { environmentGuardOutcome: input.environmentGuardOutcome }
        : {})), (input.projectGuardOutcome && projectOutcomes.has(input.projectGuardOutcome)
        ? { projectGuardOutcome: input.projectGuardOutcome }
        : {})), (input.featureGateOutcome && featureOutcomes.has(input.featureGateOutcome)
        ? { featureGateOutcome: input.featureGateOutcome }
        : {}));
}
function emitPrivacySafeWriteAudit(event) {
    console.info(JSON.stringify(Object.assign({ severity: 'INFO', event: 'CANONICAL_WRITE_CANDIDATE' }, event)));
}
//# sourceMappingURL=auditEvent.js.map