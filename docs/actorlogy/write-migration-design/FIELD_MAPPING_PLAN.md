# Field Mapping Plan

> DESIGN ONLY. WRITE EXECUTION NOT AUTHORIZED. MIGRATION NOT AUTHORIZED. BACKFILL NOT AUTHORIZED. DEPLOYMENT NOT AUTHORIZED. PRODUCTION DATA ACCESS NOT AUTHORIZED.

Shadow classifications are evidence and are never relaxed. Automatic migration, historical backfill and current new capture are false for every entry.

| legacyField | canonicalField | shadowClassification | mappingDisposition | automaticMigrationAuthorized | historicalBackfillAuthorized | newCaptureAuthorized | reason | missingnessPolicy | conversionRule | rollbackImplication |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| fatigue | fatigue_current | SEMANTIC_REVIEW_REQUIRED | MANUAL_REVIEW_REQUIRED | false | false | false | AMR MIGRATE_WITH_REVIEW; scale equivalence is unvalidated. | NO_INFERENCE | NO_AUTOMATIC_SCALE_CONVERSION | preserve legacy raw value |
| mentalTension | shooting_related_burden | BLOCKED_UNSAFE_MAPPING | BLOCKED | false | false | false | AMR DO_NOT_MIGRATE; constructs differ. | NO_INFERENCE | NONE | retain legacy only |
| sceneDemand | perceived_production_load | BLOCKED_UNSAFE_MAPPING | BLOCKED | false | false | false | AMR DO_NOT_MIGRATE; recall period and scale differ. | NO_INFERENCE | NONE | retain legacy only |
| perceivedRecovery | global_condition_anchor | BLOCKED_UNSAFE_MAPPING | BLOCKED | false | false | false | AMR DO_NOT_MIGRATE; recovery is not global condition. | NO_INFERENCE | NONE | retain legacy only |
| energyLevel | global_condition_anchor | BLOCKED_UNSAFE_MAPPING | BLOCKED | false | false | false | AMR DO_NOT_MIGRATE; energy is not global condition. | NO_INFERENCE | NONE | retain legacy only |
| focusArea | body_region_events | BLOCKED_UNSAFE_MAPPING | BLOCKED | false | false | false | KEEP_AND_WRAP remains blocked while approved ABR code count is zero. | NO_INFERENCE | NONE_UNTIL_VERSIONED_ABR_APPROVAL | preserve legacy text |
| customFocusArea | body_region_events | BLOCKED_UNSAFE_MAPPING | BLOCKED | false | false | false | Free text cannot invent region code or event structure. | NO_INFERENCE | NONE | preserve legacy text |
| sleepDuration | sleep_duration_min | BLOCKED_UNSAFE_MAPPING | BLOCKED | false | false | false | Legacy unit and default provenance are ambiguous. | NO_INFERENCE | NONE | retain legacy only |
| sleepQuality | sleep_quality | SEMANTIC_REVIEW_REQUIRED | MANUAL_REVIEW_REQUIRED | false | false | false | Range appears compatible but observed/default provenance is unknown. | NO_INFERENCE | RECORD_PROVENANCE_REVIEW_REQUIRED | preserve legacy raw value |
| muscleSoreness | physical_discomfort_current | SEMANTIC_REVIEW_REQUIRED | MANUAL_REVIEW_REQUIRED | false | false | false | Soreness is narrower than current discomfort. | NO_INFERENCE | SEMANTIC_REVIEW_REQUIRED | preserve legacy raw value |
| discomfortIntensity | physical_discomfort_current | SEMANTIC_REVIEW_REQUIRED | MANUAL_REVIEW_REQUIRED | false | false | false | Scale and provenance equivalence are unproven. | NO_INFERENCE | SEMANTIC_REVIEW_REQUIRED | preserve legacy raw value |
| userId | authenticatedActorId | BLOCKED_UNSAFE_MAPPING | BLOCKED | false | false | false | Canonical identity must be derived from server authentication. | NOT_APPLICABLE | SERVER_DERIVATION_ONLY | reject client authority |
| productionId | verifiedProjectId | SEMANTIC_REVIEW_REQUIRED | EXPLICIT_MAPPING_CANDIDATE | false | false | false | Client claim requires server membership verification. | REQUIRED_SERVER_VERIFICATION | SERVER_VERIFIED_MAPPING_ONLY | reject unverified project |
| date | productionDayKey | SEMANTIC_REVIEW_REQUIRED | MANUAL_REVIEW_REQUIRED | false | false | false | Server local date and production day policy may differ. | NO_INFERENCE | VERSIONED_DAY_RESOLUTION_REQUIRED | retain original date evidence |
| createdAt | receivedAt | STRUCTURALLY_COMPATIBLE | EXPLICIT_MAPPING_CANDIDATE | false | false | false | Both are server timestamps; semantics require explicit review. | SERVER_REQUIRED | SERVER_TIMESTAMP_MAPPING_ONLY | retain original server timestamp |
| consentRecord | serviceConsentVerified | STRUCTURALLY_COMPATIBLE | EXPLICIT_MAPPING_CANDIDATE | false | false | false | Consent must be re-verified and evidence retained. | REJECT_IF_UNVERIFIED | SERVER_REVERIFICATION_ONLY | reject write candidate |
| metrics.readiness | — | LEGACY_ONLY | DEPRECATE_NO_MIGRATION | false | false | false | Legacy composite has no canonical target. | NOT_APPLICABLE | NONE | quarantine legacy field |
| metrics.sceneRisk | — | LEGACY_ONLY | DEPRECATE_NO_MIGRATION | false | false | false | Legacy risk has no canonical target. | NOT_APPLICABLE | NONE | quarantine legacy field |
| metrics.actionLevel | — | LEGACY_ONLY | DEPRECATE_NO_MIGRATION | false | false | false | Legacy classification has no canonical target. | NOT_APPLICABLE | NONE | quarantine legacy field |
| metrics.sceneStrain | — | LEGACY_ONLY | DEPRECATE_NO_MIGRATION | false | false | false | Legacy composite has no canonical target. | NOT_APPLICABLE | NONE | quarantine legacy field |
| metrics.status | — | LEGACY_ONLY | DEPRECATE_NO_MIGRATION | false | false | false | Legacy status has no canonical target. | NOT_APPLICABLE | NONE | quarantine legacy field |
| metrics.color | — | LEGACY_ONLY | DEPRECATE_NO_MIGRATION | false | false | false | Legacy color band has no canonical target. | NOT_APPLICABLE | NONE | quarantine legacy field |
| — | support_request_status | CANONICAL_ONLY | CANONICAL_NEW_CAPTURE | false | false | false | No exact legacy support response; absence must not imply NO. | EXPLICIT_ANSWERED_OR_MISSING_ONLY | NEW_CAPTURE_AFTER_SEPARATE_AUTHORIZATION | no historical synthesis |
| — | preferred_support_timing | CANONICAL_ONLY | CANONICAL_NEW_CAPTURE | false | false | false | No legacy timing response. | EXPLICIT_ANSWERED_OR_MISSING_ONLY | NEW_CAPTURE_AFTER_SEPARATE_AUTHORIZATION | no historical synthesis |
| — | support_request_note | CANONICAL_ONLY | CANONICAL_NEW_CAPTURE | false | false | false | No exact legacy support note. | EXPLICIT_ANSWERED_OR_MISSING_ONLY | NEW_CAPTURE_AFTER_SEPARATE_AUTHORIZATION | no historical synthesis |
| — | idempotencyKey | CANONICAL_ONLY | CANONICAL_NEW_CAPTURE | false | false | false | Legacy scope cannot reconstruct an explicit key. | CANONICAL_REQUIRED | NEW_CLIENT_KEY_AFTER_SEPARATE_AUTHORIZATION | legacy fallback cannot claim canonical equivalence |
