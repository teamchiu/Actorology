# Dedicated Firebase Project Requirements

> Status: PILOT_READINESS_GAP_CLOSURE_REVIEW · APRR-0.1-DRAFT · REVIEW ONLY
>
> PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
> PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
> MIGRATION AUTHORIZATION = NOT ACTIVE
> CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE
> DEPLOYMENT AUTHORIZATION = NOT ACTIVE

A dedicated Pilot Firebase project is required. The development/emulator project must not be reused as the Pilot production project. The actual project ID is **PRODUCT_OWNER_DECISION_REQUIRED**; this review did not access or create any Firebase project.

Configuration checklist (identifiers and state only; never secrets):

- project ID and project number
- Web app ID
- Hosting site and release channel
- Functions region
- Firestore database/location and deny-by-default Rules deployment evidence
- Authentication providers, authorized domains, and test-account boundary
- Web App Check registration and provider configuration
- token-consumption service account has the least-privilege Firebase App Check Token Verifier IAM role, with non-secret role-binding evidence
- service-account inventory, least privilege, rotation owner, and no secret material in evidence
- explicit environment markers that fail closed on missing, malformed, unknown, or mismatched values

Before any authorization, a reviewer must match the checklist to the dedicated project, record non-secret identifiers, confirm separation from development/emulator projects, and verify rollback ownership.
