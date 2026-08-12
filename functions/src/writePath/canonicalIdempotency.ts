import { createHash } from 'crypto';
import type { ClientSubmission } from '../contracts/runtimeDataContract.generated';
import type { CanonicalAuthorityEvidence, CanonicalServerRecord } from './types';
import { CanonicalWriteError } from './types';

export const CANONICAL_COLLECTION = '__emulator_canonical_daily_checks';
export const IDEMPOTENCY_COLLECTION = '__emulator_canonical_idempotency';

export function canonicalScope(authority: CanonicalAuthorityEvidence, submission: ClientSubmission) {
  return [authority.authenticatedActorId, authority.verifiedProjectId, submission.productionDayKey, submission.questionnaireVersion, submission.idempotencyKey].join('|');
}

export function scopedIdempotencyHash(authority: CanonicalAuthorityEvidence, submission: ClientSubmission) {
  return createHash('sha256').update(canonicalScope(authority, submission)).digest('hex');
}

export async function resolveCanonicalIdempotency(input: {
  firestore: FirebaseFirestore.Firestore;
  authority: CanonicalAuthorityEvidence;
  submission: ClientSubmission;
  payloadHash: string;
  receivedAt: string;
}) {
  const idempotencyId = scopedIdempotencyHash(input.authority, input.submission);
  const idempotencyRef = input.firestore.collection(IDEMPOTENCY_COLLECTION).doc(idempotencyId);
  const recordRef = input.firestore.collection(CANONICAL_COLLECTION).doc();
  const persisted = await input.firestore.runTransaction(async transaction => {
    const existing = await transaction.get(idempotencyRef);
    if (existing.exists) {
      const data = existing.data() ?? {};
      if (data.payloadHash !== input.payloadHash) throw new CanonicalWriteError('IDEMPOTENCY_CONFLICT', 409);
      if (typeof data.recordId !== 'string') throw new CanonicalWriteError('IDEMPOTENCY_RECORD_INVALID', 500);
      return { outcome: 'SAME_LOGICAL_SUBMISSION' as const, recordId: data.recordId };
    }
    const recordId = recordRef.id;
    const serverRecord: CanonicalServerRecord = {
      kind: 'SERVER_RECORD',
      contractId: 'ACRDC-001',
      contractVersion: 'ACRDC-0.1-DRAFT',
      registryVersion: 'AMR-1.0-DRAFT',
      recordId: recordId as CanonicalServerRecord['recordId'],
      authenticatedActorId: input.authority.authenticatedActorId as CanonicalServerRecord['authenticatedActorId'],
      verifiedProjectId: input.authority.verifiedProjectId as CanonicalServerRecord['verifiedProjectId'],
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
    return { outcome: 'CREATED' as const, recordId };
  });
  return { ...persisted, idempotencyId };
}
