# Firestore Candidate Design

> REVIEW ONLY. IMPLEMENTATION NOT AUTHORIZED. PRODUCTION WRITE NOT AUTHORIZED. DEPLOYMENT NOT AUTHORIZED. MIGRATION NOT AUTHORIZED.

| item | value |
| --- | --- |
| collection | __emulator_canonical_daily_checks |
| recordPath | __emulator_canonical_daily_checks/{opaqueServerRecordId} |
| idempotencyCollection | __emulator_canonical_idempotency |
| idempotencyPath | __emulator_canonical_idempotency/{sha256(authenticatedActorId\|verifiedProjectId\|productionDayKey\|questionnaireVersion\|idempotencyKey)} |
| writeOwnership | SERVER_ONLY_ADMIN_SDK_AFTER_ALL_GATES |
| serverOnlyWrite | true |
| actorRead | DENY_BY_DEFAULT; separately authorize actor-own read only through a server endpoint or rules-scoped view. |
| teamChiuScopedRead | DENY_BY_DEFAULT; separately authorize approved staff/trainer/admin with verified project membership and a minimum-field view. |
| productionRead | false |
| environmentGuard | Require FIRESTORE_EMULATOR_HOST and GCLOUD_PROJECT or GOOGLE_CLOUD_PROJECT beginning demo-; otherwise fail closed. |
| rulesDecision | RULES_CHANGE_REQUIRED |
| rulesDecisionReason | Current default deny safely blocks direct reads and writes, while Admin SDK can write. The candidate actor/TEAM CHIU read requirements cannot be met without explicit scoped rules or a server read endpoint; any direct-read design therefore requires a separately reviewed Rules change. |
