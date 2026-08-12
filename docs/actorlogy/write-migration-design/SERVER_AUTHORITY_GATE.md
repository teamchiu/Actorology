# Server Authority Gate

> DESIGN ONLY. WRITE EXECUTION NOT AUTHORIZED. MIGRATION NOT AUTHORIZED. BACKFILL NOT AUTHORIZED. DEPLOYMENT NOT AUTHORIZED. PRODUCTION DATA ACCESS NOT AUTHORIZED.

A future candidate must satisfy all server-owned gates or return `WRITE_REJECTED_BY_AUTHORITY_GATE`.

## Required

- authenticationVerified
- actorRoleVerified
- approvalStatusVerified
- projectMembershipVerified
- serviceConsentVerified
- serviceConsentVersion
- verificationPerformedAt

## Client-forbidden authority

- actorId
- role
- membershipVerified
- consentVerified
- receivedAt
- serverTimestamp
- verifiedProjectId
- staffState
