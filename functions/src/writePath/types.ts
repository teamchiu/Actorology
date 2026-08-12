import type { ClientSubmission, ServerRecord } from '../contracts/runtimeDataContract.generated';

export type CanonicalFeatureGates = Readonly<{
  canonicalWriteEnabled: boolean;
  dualWriteEnabled: false;
  canonicalReadEnabled: false;
  productionCanonicalWriteEnabled: false;
}>;

export type CanonicalAuthorityEvidence = Readonly<{
  authenticatedActorId: string;
  verifiedProjectId: string;
  authenticationVerified: true;
  actorRoleVerified: true;
  approvalStatusVerified: true;
  projectMembershipVerified: true;
  serviceConsentVerified: true;
  serviceConsentVersion: string;
  verificationPerformedAt: string;
}>;

export type CanonicalValidationResult =
  | Readonly<{ ok: true; submission: ClientSubmission; payloadHash: string }>
  | Readonly<{ ok: false; code: string; issues: readonly string[] }>;

export type CanonicalWriteResult = Readonly<{
  attempted: boolean;
  outcome: 'FEATURE_OFF' | 'NO_CANONICAL_SUBMISSION' | 'CREATED' | 'SAME_LOGICAL_SUBMISSION';
  recordId?: string;
  idempotencyOutcome?: 'CREATED' | 'SAME_LOGICAL_SUBMISSION';
  audit: PrivacySafeCanonicalAuditEvent;
}>;

export type PrivacySafeCanonicalAuditEvent = Readonly<{
  contractVersion: 'ACRDC-0.1-DRAFT';
  questionnaireVersion: 'ASDC-Q-0.1' | 'APEX-Q-0.1' | 'NOT_APPLICABLE';
  resultCode: string;
  failureCode: string | null;
  retryCount: number;
  idempotencyOutcome: string;
  emulatorGuardOutcome: string;
}>;

export type CanonicalServerRecord = ServerRecord;

export class CanonicalWriteError extends Error {
  constructor(public readonly code: string, public readonly status = 400) {
    super(code);
    this.name = 'CanonicalWriteError';
  }
}
