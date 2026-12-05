"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SECURITY_CRITICAL_EVENT_TYPES = void 0;
exports.emitSecurityCriticalEvent = emitSecurityCriticalEvent;
exports.SECURITY_CRITICAL_EVENT_TYPES = [
    'PRIVACY_BOUNDARY_VIOLATION',
    'UNAUTHORIZED_READ_ACCEPTED',
    'UNAUTHORIZED_WRITE_ACCEPTED',
    'PRODUCTION_ENVIRONMENT_ESCAPE',
    'PROJECT_ISOLATION_BYPASS',
    'AUTHORITY_BYPASS',
    'APP_CHECK_BYPASS',
    'CANONICAL_LEGACY_UNEXPLAINED_DATA_LOSS',
];
const unsafeValue = (value) => /bearer\s|@|\+?\d{8,}|token|answer|comment|body.?region/i.test(value);
function emitSecurityCriticalEvent(input) {
    if (!exports.SECURITY_CRITICAL_EVENT_TYPES.includes(input.eventType))
        throw new Error('UNKNOWN_SECURITY_EVENT_TYPE');
    if (!/^[a-f0-9]{16,128}$/i.test(input.projectRefHash))
        throw new Error('INVALID_PROJECT_REFERENCE_HASH');
    if ([input.requestId, input.route, input.control, input.outcome].some(unsafeValue)) {
        throw new Error('PRIVACY_UNSAFE_SECURITY_METADATA');
    }
    if (!Number.isFinite(Date.parse(input.occurredAt)))
        throw new Error('INVALID_EVENT_TIMESTAMP');
    return Object.freeze({
        event: Object.freeze(Object.assign({ schemaVersion: 'PILOT-SECURITY-EVENT-0.1', severity: 'CRITICAL' }, input)),
        action: 'CANONICAL_GATE_OFF_REQUIRED',
        operatorReviewRequired: true,
        productOwnerEscalationRequired: true,
        automaticDestructiveAction: false,
        externalDelivery: 'NONE_LOCAL_ONLY',
    });
}
//# sourceMappingURL=securityEvent.js.map