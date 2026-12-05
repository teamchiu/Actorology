# Firestore Rules Review

> DESIGN REVIEW ONLY
> PRODUCTION WRITE NOT AUTHORIZED
> PILOT NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> APP CHECK CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

Status: **DESIGN REVIEW ONLY**. No implementation or execution authority is granted.

| resource | actorSelfRead | actorCrossUserRead | teamChiuStaffRead | productionRoleRead | researchRead | serverWrite | clientWrite | defaultDeny | evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| checkins | IMPLEMENTED_WITH_UID_AND_MEMBERSHIP | DENY | NOT_DIRECT_RULES_ACCESS | DENY | DENY | ADMIN_SDK_ONLY | DENY | true | firestore.rules match /checkins/{checkinId} |
| actor_health_records | IMPLEMENTED_UID_ONLY | DENY | DENY_PRIVATE_STORE | DENY | DENY | ADMIN_SDK_ONLY | DENY | true | firestore.rules match /actor_health_records/{actorId} |
| actor_health_shared_views | IMPLEMENTED | DENY_UNLESS_APPROVED_STAFF_SCOPE | PROJECT_INTERSECTION | DENY_NO_PRODUCTION_ROLE | DENY | ADMIN_SDK_ONLY | DENY | true | firestore.rules match /actor_health_shared_views/{actorId} |
| __emulator_canonical_daily_checks | DENY_BY_CATCH_ALL | DENY_BY_CATCH_ALL | DENY_BY_CATCH_ALL | DENY_BY_CATCH_ALL | DENY_BY_CATCH_ALL | EMULATOR_ADMIN_SDK_ONLY | DENY_BY_CATCH_ALL | true | No explicit match; final match /{path=**} |
| future canonical production placeholder | NOT_IMPLEMENTED | DENY_DESIGN | DEFER_SERVER_MEDIATED_VIEW | DENY_DESIGN | SEPARATE_AUTHORIZATION_REQUIRED | REQUIRED | DENY_DESIGN | true | CANONICAL_PRODUCTION_PATH_PRODUCT_OWNER_DECISION_REQUIRED |
