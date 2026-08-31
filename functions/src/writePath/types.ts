import type { ClientSubmission, ServerRecord } from '../contracts/runtimeDataContract.generated';

export type CanonicalFeatureGates = Readonly<{
  canonicalWriteEnabled: boolean;
  dualWriteEnabled: false;
  canonicalReadEnabled: false;
  productionCanonicalWriteEnabled: false;
}>;

export type AppCheckOutcome =
  | 'NOT_EVALUATED'
  | 'VERIFIED'
  | 'EMULATOR_BYPASS'
  | 'TOKEN_MISSING'
  | 'TOKEN_INVALID'
  | 'VERIFICATION_ERROR'
  | 'REPLAY_REJECTED'
  | 'CONSUMPTION_PERMISSION_DENIED'
  | 'SERVICE_UNAVAILABLE'
  | 'CONFIG_MISSING'
  | 'CONFIG_MALFORMED'
  | 'ENFORCEMENT_DISABLED';

export type EnvironmentGuardOutcome =
  | 'NOT_EVALUATED'
  | 'EMULATOR_ALLOWED'
  | 'MISSING_ENVIRONMENT_BLOCKED'
  | 'UNKNOWN_ENVIRONMENT_BLOCKED'
  | 'PRODUCTION_CANDIDATE_BLOCKED';

export type ProjectGuardOutcome =
  | 'NOT_EVALUATED'
  | 'DEMO_PROJECT_ALLOWED'
  | 'MISSING_PROJECT_BLOCKED'
  | 'PROJECT_MISMATCH_BLOCKED'
  | 'PRODUCTION_PROJECT_UNRESOLVED';

export type FeatureGateOutcome =
  | 'NOT_EVALUATED'
  | 'DEFAULT_OFF'
  | 'EMULATOR_CANDIDATE_ALLOWED'
  | 'HARDENING_BLOCKED';

export type HardeningFailureCode =
  | 'FEATURE_DISABLED'
  | 'APP_CHECK_CONFIG_MISSING'
  | 'APP_CHECK_CONFIG_MALFORMED'
  | 'APP_CHECK_TOKEN_MISSING'
  | 'APP_CHECK_TOKEN_INVALID'
  | 'APP_CHECK_VERIFICATION_ERROR'
  | 'APP_CHECK_REPLAY_REJECT'
  | 'APP_CHECK_CONSUMPTION_PERMISSION_DENIED'
  | 'APP_CHECK_SERVICE_UNAVAILABLE'
  | 'APP_CHECK_ENFORCEMENT_DISABLED'
  | 'ENVIRONMENT_CONFIG_MISSING'
  | 'UNKNOWN_ENVIRONMENT'
  | 'PROJECT_ID_MISSING'
  | 'PROJECT_ID_MISMATCH'
  | 'PRODUCTION_PROJECT_UNRESOLVED'
  | 'AUTHORITY_FAILURE'
  | 'VERSION_MISMATCH';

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
  appCheckOutcome?: AppCheckOutcome;
  environmentGuardOutcome?: EnvironmentGuardOutcome;
  projectGuardOutcome?: ProjectGuardOutcome;
  featureGateOutcome?: FeatureGateOutcome;
}>;

export type CanonicalServerRecord = ServerRecord;

export class CanonicalWriteError extends Error {
  constructor(public readonly code: string, public readonly status = 400) {
    super(code);
    this.name = 'CanonicalWriteError';
  }
}
