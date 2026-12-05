"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildVerifiedCanonicalAuthority = buildVerifiedCanonicalAuthority;
const types_1 = require("./types");
function buildVerifiedCanonicalAuthority(input) {
    var _a;
    const actorId = typeof input.authenticatedUid === 'string' ? input.authenticatedUid : '';
    const projectId = typeof input.requestedProjectId === 'string' ? input.requestedProjectId : '';
    const profile = input.requesterProfile;
    if (!actorId || !profile || profile.uid !== actorId || profile.role !== 'actor' ||
        profile.status !== 'approved' || !projectId || !profile.productionIds.includes(projectId) ||
        !input.serviceConsentVerified || !input.serviceConsentVersion) {
        throw new types_1.CanonicalWriteError('WRITE_REJECTED_BY_AUTHORITY_GATE', 403);
    }
    return {
        authenticatedActorId: actorId,
        verifiedProjectId: projectId,
        authenticationVerified: true,
        actorRoleVerified: true,
        approvalStatusVerified: true,
        projectMembershipVerified: true,
        serviceConsentVerified: true,
        serviceConsentVersion: input.serviceConsentVersion,
        verificationPerformedAt: ((_a = input.now) !== null && _a !== void 0 ? _a : new Date()).toISOString(),
    };
}
//# sourceMappingURL=serverAuthorityGate.js.map