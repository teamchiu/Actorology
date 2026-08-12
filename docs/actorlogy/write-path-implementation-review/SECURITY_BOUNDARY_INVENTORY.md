# Security Boundary Inventory

> REVIEW ONLY. IMPLEMENTATION NOT AUTHORIZED. PRODUCTION WRITE NOT AUTHORIZED. DEPLOYMENT NOT AUTHORIZED. MIGRATION NOT AUTHORIZED.

| boundary | status | evidence |
| --- | --- | --- |
| Firebase Authentication | IMPLEMENTED | setupAuthMiddleware verifies Bearer token with admin.auth().verifyIdToken and derives uid. |
| Actor role verification | IMPLEMENTED | daily-check handler requires requesterProfile.role === actor. |
| Approval verification | IMPLEMENTED | daily-check handler requires requesterProfile.status === approved. |
| Project membership | IMPLEMENTED | requested productionId must be included in server-loaded productionIds. |
| Service consent | IMPLEMENTED | route reads the versioned consent document and validateRequiredServiceConsent requires accepted daily_check_privacy. |
| Consent version | IMPLEMENTED | document id and consentVersion must equal REQUIRED_SERVICE_CONSENT_VERSION v1. |
| App Check source | PARTIAL | client token and server verification exist, but enforcement depends on REQUIRE_APP_CHECK or FUNCTIONS_REQUIRE_APP_CHECK environment configuration. |
| Rate limiting | IMPLEMENTED | assertRateLimit daily_check_actor uses actor-scoped Firestore transaction; existing duplicate response occurs before limit. |
| Request size / shape | PARTIAL | Express JSON limit is 64kb and answer fields are normalized, but top-level additional properties and client date are not rejected and ACRDC is not used. |
