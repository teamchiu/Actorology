export type CanonicalReconciliationState = 'CONSISTENT' | 'LEGACY_ONLY' | 'CANDIDATE_ONLY' | 'IDEMPOTENCY_CONFLICT' | 'INDETERMINATE' | 'PRIVACY_BLOCK';

export function classifyCanonicalReconciliation(input: {
  legacyCommitted: boolean | null;
  candidateCommitted: boolean | null;
  idempotencyConflict?: boolean;
  privacyBoundaryViolation?: boolean;
}) {
  let state: CanonicalReconciliationState = 'INDETERMINATE';
  if (input.privacyBoundaryViolation) state = 'PRIVACY_BLOCK';
  else if (input.idempotencyConflict) state = 'IDEMPOTENCY_CONFLICT';
  else if (input.legacyCommitted === true && input.candidateCommitted === true) state = 'CONSISTENT';
  else if (input.legacyCommitted === true && input.candidateCommitted === false) state = 'LEGACY_ONLY';
  else if (input.legacyCommitted === false && input.candidateCommitted === true) state = 'CANDIDATE_ONLY';
  return { state, operatorReviewRequired: state !== 'CONSISTENT', destructiveCompensationAuthorized: false } as const;
}
