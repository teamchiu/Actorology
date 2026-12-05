# Identity and Consent Compatibility

> Synthetic-only compatibility assessment. No real-user or production data was accessed. Migration, writes, deployment, push, and production use are unauthorized. Legacy composites must not be migrated into the canonical contract.

Legacy client `userId`, `productionId`, role-like claims and consent-like payload values are not authoritative. Canonical `authenticatedActorId`, `verifiedProjectId`, `receivedAt`, authentication/membership/role assertions and `serviceConsentVerified` are server-owned. A future authorized path must authenticate identity, verify membership and re-check consent server-side; it must never copy client identity or consent assertions.
