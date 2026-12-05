# Semantic Differences

> Synthetic-only compatibility assessment. No real-user or production data was accessed. Migration, writes, deployment, push, and production use are unauthorized. Legacy composites must not be migrated into the canonical contract.

- **fatigue → fatigue_current**: AMR MIGRATE_WITH_REVIEW; legacy 1..5 and canonical 0..10 equivalence is unvalidated
- **mentalTension → shooting_related_burden**: AMR DO_NOT_MIGRATE; constructs are not equivalent
- **sceneDemand → perceived_production_load**: AMR DO_NOT_MIGRATE; now/today demand differs from entire-day perceived load
- **perceivedRecovery → global_condition_anchor**: AMR DO_NOT_MIGRATE; recovery is not global condition
- **energyLevel → global_condition_anchor**: AMR DO_NOT_MIGRATE; energy is not global condition
- **focusArea → body_region_events**: AMR KEEP_AND_WRAP but ABR dictionary currently has zero approved codes
- **customFocusArea → body_region_events**: unstructured body text cannot create approved region codes
- **sleepDuration → sleep_duration_min**: legacy latent default 3 has no proven unit semantics
- **sleepQuality → sleep_quality**: same nominal 1..5 range but latent default obscures observation
- **muscleSoreness → physical_discomfort_current**: soreness is narrower than current physical discomfort
- **discomfortIntensity → physical_discomfort_current**: possible semantic overlap lacks versioned provenance
- **userId → authenticatedActorId**: canonical identity must be server-authenticated
- **productionId → verifiedProjectId**: client project claim is untrusted until server membership verification
- **date → productionDayKey**: legacy server date and canonical production-day policy are not proven identical
