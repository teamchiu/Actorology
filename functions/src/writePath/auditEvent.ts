import type { PrivacySafeCanonicalAuditEvent } from './types';

const appCheckOutcomes = new Set<NonNullable<PrivacySafeCanonicalAuditEvent['appCheckOutcome']>>([
  'NOT_EVALUATED', 'VERIFIED', 'EMULATOR_BYPASS', 'TOKEN_MISSING', 'TOKEN_INVALID',
  'VERIFICATION_ERROR', 'CONFIG_MISSING', 'CONFIG_MALFORMED', 'ENFORCEMENT_DISABLED',
]);
const environmentOutcomes = new Set<NonNullable<PrivacySafeCanonicalAuditEvent['environmentGuardOutcome']>>([
  'NOT_EVALUATED', 'EMULATOR_ALLOWED', 'MISSING_ENVIRONMENT_BLOCKED',
  'UNKNOWN_ENVIRONMENT_BLOCKED', 'PRODUCTION_CANDIDATE_BLOCKED',
]);
const projectOutcomes = new Set<NonNullable<PrivacySafeCanonicalAuditEvent['projectGuardOutcome']>>([
  'NOT_EVALUATED', 'DEMO_PROJECT_ALLOWED', 'MISSING_PROJECT_BLOCKED',
  'PROJECT_MISMATCH_BLOCKED', 'PRODUCTION_PROJECT_UNRESOLVED',
]);
const featureOutcomes = new Set<NonNullable<PrivacySafeCanonicalAuditEvent['featureGateOutcome']>>([
  'NOT_EVALUATED', 'DEFAULT_OFF', 'EMULATOR_CANDIDATE_ALLOWED', 'HARDENING_BLOCKED',
]);

export function buildPrivacySafeWriteAuditEvent(input: Partial<PrivacySafeCanonicalAuditEvent>): PrivacySafeCanonicalAuditEvent {
  return {
    contractVersion: 'ACRDC-0.1-DRAFT',
    questionnaireVersion: input.questionnaireVersion ?? 'NOT_APPLICABLE',
    resultCode: input.resultCode ?? 'NOT_ATTEMPTED',
    failureCode: input.failureCode ?? null,
    retryCount: Number.isInteger(input.retryCount) && (input.retryCount ?? 0) >= 0 ? input.retryCount as number : 0,
    idempotencyOutcome: input.idempotencyOutcome ?? 'NOT_ATTEMPTED',
    emulatorGuardOutcome: input.emulatorGuardOutcome ?? 'NOT_EVALUATED',
    ...(input.appCheckOutcome && appCheckOutcomes.has(input.appCheckOutcome)
      ? { appCheckOutcome: input.appCheckOutcome }
      : {}),
    ...(input.environmentGuardOutcome && environmentOutcomes.has(input.environmentGuardOutcome)
      ? { environmentGuardOutcome: input.environmentGuardOutcome }
      : {}),
    ...(input.projectGuardOutcome && projectOutcomes.has(input.projectGuardOutcome)
      ? { projectGuardOutcome: input.projectGuardOutcome }
      : {}),
    ...(input.featureGateOutcome && featureOutcomes.has(input.featureGateOutcome)
      ? { featureGateOutcome: input.featureGateOutcome }
      : {}),
  };
}

export function emitPrivacySafeWriteAudit(event: PrivacySafeCanonicalAuditEvent) {
  console.info(JSON.stringify({ severity: 'INFO', event: 'CANONICAL_WRITE_CANDIDATE', ...event }));
}
