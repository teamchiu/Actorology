# Authority Provenance Audit

## Result

`PASS`

| Evidence | Provenance |
| --- | --- |
| authenticatedActorId | Firebase Auth verified token -> `res.locals.uid` |
| actorRoleVerified | server-loaded requester profile role equals `actor` |
| approvalStatusVerified | server-loaded requester profile status equals `approved` |
| verifiedProjectId | request project ID accepted only after server profile membership check |
| projectMembershipVerified | server-loaded `productionIds` contains verified project ID |
| serviceConsentVerified | Firestore server read at `users/{uid}/consents/v1` plus contract validator |
| serviceConsentVersion | server constant `REQUIRED_SERVICE_CONSENT_VERSION` |
| verificationPerformedAt | server clock, with deterministic injection only for unit tests |

Client-supplied actor IDs, roles, approval flags, membership flags, consent flags, and server timestamps are rejected by strict canonical validation. The only client project claim is treated as a requested project and must match server membership and canonical payload scope.

Authentication, role, approval, membership, and consent execute before the canonical coordinator. EWAA-001 concerns the later relative order between canonical commit and legacy validation, not authority provenance.

