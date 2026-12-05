"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.REQUIRED_SERVICE_CONSENT_VERSION = void 0;
exports.validateRequiredServiceConsent = validateRequiredServiceConsent;
exports.REQUIRED_SERVICE_CONSENT_VERSION = 'v1';
function toValidDate(value) {
    if (typeof value === 'string') {
        const parsed = new Date(value);
        return Number.isNaN(parsed.getTime()) ? null : parsed;
    }
    if (value && typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
        const parsed = value.toDate();
        return parsed instanceof Date && !Number.isNaN(parsed.getTime()) ? parsed : null;
    }
    return null;
}
function validateRequiredServiceConsent(value) {
    if (!value || typeof value !== 'object')
        return 'CONSENT_REQUIRED';
    const consent = value;
    if (consent.consentVersion !== exports.REQUIRED_SERVICE_CONSENT_VERSION)
        return 'CONSENT_VERSION_MISMATCH';
    const acceptedAt = toValidDate(consent.acceptedAt);
    const isRevoked = consent.revoked === true || consent.invalid === true || Boolean(consent.revokedAt) || Boolean(consent.invalidatedAt);
    if (consent.accepted !== true ||
        consent.consentType !== 'daily_check_privacy' ||
        !acceptedAt ||
        acceptedAt.getTime() > Date.now() + 5 * 60 * 1000 ||
        isRevoked) {
        return 'CONSENT_INVALID';
    }
    return null;
}
//# sourceMappingURL=serviceConsent.js.map