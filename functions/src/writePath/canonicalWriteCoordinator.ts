import { buildPrivacySafeWriteAuditEvent, emitPrivacySafeWriteAudit } from './auditEvent';
import { resolveCanonicalIdempotency } from './canonicalIdempotency';
import { validateCanonicalSubmission } from './canonicalValidator';
import { assertEmulatorOnlyWriteEnvironment, getCanonicalWriteFeatureGates } from './featureGates';
import type { CanonicalAuthorityEvidence, CanonicalWriteResult } from './types';
import { CanonicalWriteError } from './types';

export async function coordinateEmulatorCanonicalWrite(input: {
  firestore: FirebaseFirestore.Firestore;
  rawSubmission: unknown;
  authority: CanonicalAuthorityEvidence;
  env?: Readonly<Record<string, string | undefined>>;
  now?: Date;
}): Promise<CanonicalWriteResult> {
  const gates = getCanonicalWriteFeatureGates(input.env);
  if (!gates.canonicalWriteEnabled) {
    return { attempted: false, outcome: 'FEATURE_OFF', audit: buildPrivacySafeWriteAuditEvent({ resultCode: 'FEATURE_OFF' }) };
  }
  if (input.rawSubmission === undefined) {
    return { attempted: false, outcome: 'NO_CANONICAL_SUBMISSION', audit: buildPrivacySafeWriteAuditEvent({ resultCode: 'NO_CANONICAL_SUBMISSION' }) };
  }
  const guard = assertEmulatorOnlyWriteEnvironment(gates, input.env);
  const validation = validateCanonicalSubmission(input.rawSubmission);
  if (!validation.ok) throw new CanonicalWriteError(validation.code, 400);
  if (validation.submission.requestedProjectId !== input.authority.verifiedProjectId) {
    throw new CanonicalWriteError('WRITE_REJECTED_BY_AUTHORITY_GATE', 403);
  }
  const result = await resolveCanonicalIdempotency({
    firestore: input.firestore,
    authority: input.authority,
    submission: validation.submission,
    payloadHash: validation.payloadHash,
    receivedAt: (input.now ?? new Date()).toISOString(),
  });
  const audit = buildPrivacySafeWriteAuditEvent({
    questionnaireVersion: validation.submission.questionnaireVersion,
    resultCode: result.outcome,
    retryCount: result.outcome === 'SAME_LOGICAL_SUBMISSION' ? 1 : 0,
    idempotencyOutcome: result.outcome,
    emulatorGuardOutcome: guard.outcome,
  });
  emitPrivacySafeWriteAudit(audit);
  return { attempted: true, outcome: result.outcome, recordId: result.recordId, idempotencyOutcome: result.outcome, audit };
}
