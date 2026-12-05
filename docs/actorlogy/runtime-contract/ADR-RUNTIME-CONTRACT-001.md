# ADR-RUNTIME-CONTRACT-001: ACRDC Identifier Decision

> **Development Contract Draft.** Runtime read authorized: **NO**. Runtime write authorized: **NO**. Firestore migration authorized: **NO**. Production deployment authorized: **NO**. Composite authorized: **NO**. Prediction authorized: **NO**. Production individual access is prohibited. No real-user data may be used. Questionnaire runtime work cannot begin before Step 2B authorization, and a write path cannot begin before Step 2D authorization.

- Contract ID: `ACRDC-001`
- Contract version: `ACRDC-0.1-DRAFT`
- Registry: `AMR-1.0-DRAFT`

## Decision

The Product Owner decision in HUMAN-APPROVAL-006 establishes **ACRDC** as **Actorlogy Canonical Runtime Data Contract**. `ACRDC-001` and `ACRDC-0.1-DRAFT` replace the rejected shortened identifiers in schemas, metadata, adapters, artifacts, fixtures, tests, and official documents. Filenames remain stable to avoid unnecessary path churn.

## Consequences

This is identifier and static-contract correction only. Replacement and revision of submitted records remain `NOT_AUTHORIZED`; the server record identifier policy is `OPAQUE_SERVER_ID`.
