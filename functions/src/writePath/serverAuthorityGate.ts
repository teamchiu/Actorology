import type { RequesterProfile } from '../types';
import type { CanonicalAuthorityEvidence } from './types';
import { CanonicalWriteError } from './types';

export function buildVerifiedCanonicalAuthority(input: {
  authenticatedUid: unknown;
  requestedProjectId: unknown;
  requesterProfile: RequesterProfile | null;
  serviceConsentVerified: boolean;
  serviceConsentVersion: string;
  now?: Date;
}): CanonicalAuthorityEvidence {
  const actorId = typeof input.authenticatedUid === 'string' ? input.authenticatedUid : '';
  const projectId = typeof input.requestedProjectId === 'string' ? input.requestedProjectId : '';
  const profile = input.requesterProfile;
  if (!actorId || !profile || profile.uid !== actorId || profile.role !== 'actor' ||
      profile.status !== 'approved' || !projectId || !profile.productionIds.includes(projectId) ||
      !input.serviceConsentVerified || !input.serviceConsentVersion) {
    throw new CanonicalWriteError('WRITE_REJECTED_BY_AUTHORITY_GATE', 403);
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
    verificationPerformedAt: (input.now ?? new Date()).toISOString(),
  };
}
