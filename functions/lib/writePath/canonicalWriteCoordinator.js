"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.coordinateEmulatorCanonicalWrite = coordinateEmulatorCanonicalWrite;
const auditEvent_1 = require("./auditEvent");
const canonicalIdempotency_1 = require("./canonicalIdempotency");
const canonicalValidator_1 = require("./canonicalValidator");
const featureGates_1 = require("./featureGates");
const types_1 = require("./types");
async function coordinateEmulatorCanonicalWrite(input) {
    var _a;
    const gates = (0, featureGates_1.getCanonicalWriteFeatureGates)(input.env);
    if (!gates.canonicalWriteEnabled) {
        return { attempted: false, outcome: 'FEATURE_OFF', audit: (0, auditEvent_1.buildPrivacySafeWriteAuditEvent)({ resultCode: 'FEATURE_OFF' }) };
    }
    if (input.rawSubmission === undefined) {
        return { attempted: false, outcome: 'NO_CANONICAL_SUBMISSION', audit: (0, auditEvent_1.buildPrivacySafeWriteAuditEvent)({ resultCode: 'NO_CANONICAL_SUBMISSION' }) };
    }
    const guard = (0, featureGates_1.assertEmulatorOnlyWriteEnvironment)(gates, input.env);
    const validation = (0, canonicalValidator_1.validateCanonicalSubmission)(input.rawSubmission);
    if (!validation.ok)
        throw new types_1.CanonicalWriteError(validation.code, 400);
    if (validation.submission.requestedProjectId !== input.authority.verifiedProjectId) {
        throw new types_1.CanonicalWriteError('WRITE_REJECTED_BY_AUTHORITY_GATE', 403);
    }
    const result = await (0, canonicalIdempotency_1.resolveCanonicalIdempotency)({
        firestore: input.firestore,
        authority: input.authority,
        submission: validation.submission,
        payloadHash: validation.payloadHash,
        receivedAt: ((_a = input.now) !== null && _a !== void 0 ? _a : new Date()).toISOString(),
    });
    const audit = (0, auditEvent_1.buildPrivacySafeWriteAuditEvent)({
        questionnaireVersion: validation.submission.questionnaireVersion,
        resultCode: result.outcome,
        retryCount: result.outcome === 'SAME_LOGICAL_SUBMISSION' ? 1 : 0,
        idempotencyOutcome: result.outcome,
        emulatorGuardOutcome: guard.outcome,
    });
    (0, auditEvent_1.emitPrivacySafeWriteAudit)(audit);
    return { attempted: true, outcome: result.outcome, recordId: result.recordId, idempotencyOutcome: result.outcome, audit };
}
//# sourceMappingURL=canonicalWriteCoordinator.js.map