"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.classifyCanonicalReconciliation = classifyCanonicalReconciliation;
function classifyCanonicalReconciliation(input) {
    let state = 'INDETERMINATE';
    if (input.privacyBoundaryViolation)
        state = 'PRIVACY_BLOCK';
    else if (input.idempotencyConflict)
        state = 'IDEMPOTENCY_CONFLICT';
    else if (input.legacyCommitted === true && input.candidateCommitted === true)
        state = 'CONSISTENT';
    else if (input.legacyCommitted === true && input.candidateCommitted === false)
        state = 'LEGACY_ONLY';
    else if (input.legacyCommitted === false && input.candidateCommitted === true)
        state = 'CANDIDATE_ONLY';
    return { state, operatorReviewRequired: state !== 'CONSISTENT', destructiveCompensationAuthorized: false };
}
//# sourceMappingURL=reconciliation.js.map