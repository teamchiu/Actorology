import type { PrivacySafeCanonicalAuditEvent } from './types';

export function buildPrivacySafeWriteAuditEvent(input: Partial<PrivacySafeCanonicalAuditEvent>): PrivacySafeCanonicalAuditEvent {
  return {
    contractVersion: 'ACRDC-0.1-DRAFT',
    questionnaireVersion: input.questionnaireVersion ?? 'NOT_APPLICABLE',
    resultCode: input.resultCode ?? 'NOT_ATTEMPTED',
    failureCode: input.failureCode ?? null,
    retryCount: Number.isInteger(input.retryCount) && (input.retryCount ?? 0) >= 0 ? input.retryCount as number : 0,
    idempotencyOutcome: input.idempotencyOutcome ?? 'NOT_ATTEMPTED',
    emulatorGuardOutcome: input.emulatorGuardOutcome ?? 'NOT_EVALUATED',
  };
}

export function emitPrivacySafeWriteAudit(event: PrivacySafeCanonicalAuditEvent) {
  console.info(JSON.stringify({ severity: 'INFO', event: 'CANONICAL_WRITE_CANDIDATE', ...event }));
}
