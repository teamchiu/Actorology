# Retention Local Implementation

`functions/src/pilotReadiness/retentionPolicy.ts` implements the pure policy `endedAt + 90 UTC calendar days`, eligibility and closed record classification.

`functions/src/pilotReadiness/retentionJob.ts::pilotRetentionJob` is a pure local planner. It accepts only hashed record/project references, emits bounded resumable pages and deterministic receipts, and imports no Firebase API.

`retentionExecutionEnabled=false`. No scheduled function is exported, no Firestore read/write occurs and no delete/deidentify action is performed.
