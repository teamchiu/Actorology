"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IDEMPOTENCY_COLLECTION = exports.CANONICAL_COLLECTION = void 0;
exports.canonicalScope = canonicalScope;
exports.scopedIdempotencyHash = scopedIdempotencyHash;
exports.resolveCanonicalIdempotency = resolveCanonicalIdempotency;
const crypto_1 = require("crypto");
const types_1 = require("./types");
exports.CANONICAL_COLLECTION = '__emulator_canonical_daily_checks';
exports.IDEMPOTENCY_COLLECTION = '__emulator_canonical_idempotency';
function canonicalScope(authority, submission) {
    return [authority.authenticatedActorId, authority.verifiedProjectId, submission.productionDayKey, submission.questionnaireVersion, submission.idempotencyKey].join('|');
}
function scopedIdempotencyHash(authority, submission) {
    return (0, crypto_1.createHash)('sha256').update(canonicalScope(authority, submission)).digest('hex');
}
async function resolveCanonicalIdempotency(input) {
    const idempotencyId = scopedIdempotencyHash(input.authority, input.submission);
    const idempotencyRef = input.firestore.collection(exports.IDEMPOTENCY_COLLECTION).doc(idempotencyId);
    const recordRef = input.firestore.collection(exports.CANONICAL_COLLECTION).doc();
    const persisted = await input.firestore.runTransaction(async (transaction) => {
        var _a;
        const existing = await transaction.get(idempotencyRef);
        if (existing.exists) {
            const data = (_a = existing.data()) !== null && _a !== void 0 ? _a : {};
            if (data.payloadHash !== input.payloadHash)
                throw new types_1.CanonicalWriteError('IDEMPOTENCY_CONFLICT', 409);
            if (typeof data.recordId !== 'string')
                throw new types_1.CanonicalWriteError('IDEMPOTENCY_RECORD_INVALID', 500);
            return { outcome: 'SAME_LOGICAL_SUBMISSION', recordId: data.recordId };
        }
        const recordId = recordRef.id;
        const serverRecord = {
            kind: 'SERVER_RECORD',
            contractId: 'ACRDC-001',
            contractVersion: 'ACRDC-0.1-DRAFT',
            registryVersion: 'AMR-1.0-DRAFT',
            recordId: recordId,
            authenticatedActorId: input.authority.authenticatedActorId,
            verifiedProjectId: input.authority.verifiedProjectId,
            receivedAt: input.receivedAt,
            serverVerification: {
                authenticationVerified: true,
                actorRoleVerified: true,
                approvalStatusVerified: true,
                projectMembershipVerified: true,
                serviceConsentVerified: true,
                serviceConsentVersion: input.authority.serviceConsentVersion,
                verificationPerformedAt: input.authority.verificationPerformedAt,
            },
            clientPayload: input.submission,
        };
        transaction.create(recordRef, serverRecord);
        transaction.create(idempotencyRef, {
            recordId,
            payloadHash: input.payloadHash,
            contractVersion: 'ACRDC-0.1-DRAFT',
            questionnaireVersion: input.submission.questionnaireVersion,
            outcome: 'CREATED',
            createdAt: input.receivedAt,
        });
        return { outcome: 'CREATED', recordId };
    });
    return Object.assign(Object.assign({}, persisted), { idempotencyId });
}
//# sourceMappingURL=canonicalIdempotency.js.map