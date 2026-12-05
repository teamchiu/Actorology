# Field Authority Matrix

> **Development Contract Draft.** Runtime read authorized: **NO**. Runtime write authorized: **NO**. Firestore migration authorized: **NO**. Production deployment authorized: **NO**. Composite authorized: **NO**. Prediction authorized: **NO**. Production individual access is prohibited. No real-user data may be used. Questionnaire runtime work cannot begin before Step 2B authorization, and a write path cannot begin before Step 2D authorization.

- Contract ID: `ACRDC-001`
- Contract version: `ACRDC-0.1-DRAFT`
- Registry: `AMR-1.0-DRAFT`

| Field | Client writable | Server owned | Actor readable | Cross-user | TEAM CHIU project-scoped | Production | Research + separate consent | Privacy |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `requestedProjectId` | true | false | true | false | false | false | false | PROJECT_CLAIM_UNTRUSTED |
| `productionDayKey` | true | false | true | false | true | false | true | SENSITIVE_OPERATIONAL |
| `questionnaireVersion` | true | false | true | false | true | false | true | CONTRACT_METADATA |
| `idempotencyKey` | true | false | false | false | false | false | false | SECURITY_METADATA |
| `clientSubmittedAt` | true | false | true | false | true | false | true | SENSITIVE_OPERATIONAL |
| `responses` | true | false | true | false | true | false | true | HIGHLY_SENSITIVE_SELF_REPORT |
| `bodyRegionEvents` | true | false | true | false | true | false | true | HIGHLY_SENSITIVE_BODY_DATA |
| `support_request_status` | true | false | true | false | true | false | true | HIGHLY_SENSITIVE_SUPPORT_DATA |
| `support_request_note` | true | false | true | false | true | false | true | HIGHLY_SENSITIVE_FREE_TEXT |
| `recordId` | false | true | true | false | true | false | false | PSEUDONYMOUS_IDENTIFIER |
| `authenticatedActorId` | false | true | true | false | true | false | false | DIRECT_IDENTIFIER |
| `verifiedProjectId` | false | true | true | false | true | false | false | PROJECT_IDENTIFIER |
| `receivedAt` | false | true | true | false | true | false | true | SENSITIVE_OPERATIONAL |
| `authenticationVerified` | false | true | false | false | true | false | false | SECURITY_ASSERTION |
| `actorRoleVerified` | false | true | false | false | true | false | false | SECURITY_ASSERTION |
| `approvalStatusVerified` | false | true | false | false | true | false | false | SECURITY_ASSERTION |
| `projectMembershipVerified` | false | true | false | false | true | false | false | SECURITY_ASSERTION |
| `serviceConsentVerified` | false | true | false | false | true | false | false | CONSENT_ASSERTION |
| `serviceConsentVersion` | false | true | true | false | true | false | false | CONSENT_METADATA |
| `verificationPerformedAt` | false | true | false | false | true | false | false | SECURITY_METADATA |
| `staffProcessingState` | false | true | false | false | true | false | false | RESTRICTED_OPERATIONAL |

Research access additionally requires separate consent and pseudonymization. Email, phone, and display name are not contract fields.
