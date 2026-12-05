# Information Loss Register

> Synthetic-only compatibility assessment. No real-user or production data was accessed. Migration, writes, deployment, push, and production use are unauthorized. Legacy composites must not be migrated into the canonical contract.

- fatigue → fatigue_current: scale transform would invent meaning; action: human-reviewed explicit mapping only.
- mentalTension → shooting_related_burden: construct substitution; action: do not migrate.
- sceneDemand → perceived_production_load: recall-period and scale mismatch; action: collect new canonical response.
- perceivedRecovery → global_condition_anchor: construct substitution; action: collect new canonical response.
- energyLevel → global_condition_anchor: construct substitution; action: collect new canonical response.
- focusArea → body_region_events: region code and event identity absent; action: preserve legacy text; wait for approved ABR dictionary.
- customFocusArea → body_region_events: structure and code absent; action: preserve legacy text only.
- sleepDuration → sleep_duration_min: unit ambiguity; action: collect canonical minutes.
- sleepQuality → sleep_quality: observed versus defaulted unknown; action: review provenance per record; no automatic migration.
- muscleSoreness → physical_discomfort_current: construct and provenance mismatch; action: semantic review; prefer new collection.
- discomfortIntensity → physical_discomfort_current: scale/provenance mismatch; action: semantic review; prefer new collection.
- userId → authenticatedActorId: identity spoofing; action: derive from server authentication only.
- productionId → verifiedProjectId: cross-project authorization; action: server verification only.
- date → productionDayKey: timezone and production-day boundary; action: define server-owned production-day resolution.
- createdAt → receivedAt: legacy timestamp semantics need audit; action: explicit reviewed mapping only after authorization.
- consentRecord → serviceConsentVerified: version/evidence must remain linked; action: re-verify on server; never copy client value.
- metrics.readiness → none: would create prohibited readiness field; action: quarantine and deprecate later.
- metrics.sceneRisk → none: would create prohibited risk field; action: quarantine and deprecate later.
- metrics.actionLevel → none: would create unapproved classification; action: quarantine and deprecate later.
- metrics.sceneStrain → none: would create unapproved composite; action: quarantine.
- metrics.status → none: would create unapproved outcome label; action: quarantine.
- metrics.color → none: would create unapproved band; action: quarantine.
- none → support_request_status: legacy absence cannot infer NO; action: collect as new canonical field only after authorization.
- none → preferred_support_timing: cannot infer; action: new collection only.
- none → support_request_note: generic legacy free text is not equivalent; action: new collection only.
- none → idempotencyKey: cannot reconstruct stable submission identity; action: design new server-verified idempotency path.
