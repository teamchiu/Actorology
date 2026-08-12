# Legacy Contract Inventory

> Synthetic-only compatibility assessment. No real-user or production data was accessed. Migration, writes, deployment, push, and production use are unauthorized. Legacy composites must not be migrated into the canonical contract.

Inventory was derived from static repository source, types, schema, Rules and tests only. Firestore was not queried.

| legacyField | sourceLocation | type | range | required | nullable | missingBehavior | clientWritable | serverOwned | runtimeUsed | derivedMetricUsed | privacyNotes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| perceivedRecovery | src/routes/me/checkin.tsx; functions/src/scienceEngine.ts | integer | 1..5 | true | false | omission rejected; utility default may infer | true | false | true | true | sensitive self-report |
| fatigue | src/routes/me/checkin.tsx; functions/src/scienceEngine.ts | integer | 1..5 | true | false | omission rejected | true | false | true | true | sensitive self-report |
| mentalTension | src/routes/me/checkin.tsx; functions/src/scienceEngine.ts | integer | 1..5 | true | false | omission rejected | true | false | true | true | highly sensitive self-report |
| energyLevel | src/routes/me/checkin.tsx; functions/src/scienceEngine.ts | integer | 1..5 | true | false | omission rejected; utility default may infer | true | false | true | true | sensitive self-report |
| focusArea | src/routes/me/checkin.tsx; functions/src/scienceEngine.ts | string | 1..120 chars | true | false | empty rejected; utility default General | true | false | true | false | highly sensitive body-region text |
| customFocusArea | src/routes/me/checkin.tsx | string | free text | false | false | omitted unless focusArea Other | true | false | true | false | highly sensitive free text |
| sceneDemand | src/routes/me/checkin.tsx; functions/src/scienceEngine.ts | integer | 1..5 | true | false | omission rejected; utility default 3 | true | false | true | true | sensitive production context |
| demandingScene | functions/src/types.ts; functions/src/scienceEngine.ts | string | 0..120 chars | false | false | omitted | true | false | true | false | sensitive production free text |
| sleepDuration | src/utils/scienceEngine.ts; src/utils/checkinInitialState.ts | number | legacy scale, default 3 | false | false | default 3 | true | false | false | true | latent compatibility field |
| sleepQuality | src/utils/scienceEngine.ts; src/utils/checkinInitialState.ts | number | legacy scale, default 3 | false | false | default 3 | true | false | false | true | latent compatibility field |
| muscleSoreness | src/utils/scienceEngine.ts | number | legacy scale | false | false | defaulted | true | false | false | true | latent highly sensitive field |
| jointStiffness | src/utils/scienceEngine.ts | number | legacy scale | false | false | defaulted | true | false | false | true | latent highly sensitive field |
| discomfortIntensity | src/utils/scienceEngine.ts | number | legacy scale | false | false | defaulted | true | false | false | true | latent highly sensitive field |
| userId | src/services/checkinSubmission.ts; src/types/checkin.ts | string | identifier | true | false | required locally; stripped from API body | true | false | true | false | direct identifier; never trust for canonical identity |
| productionId | src/services/checkinSubmission.ts; functions/src/routes/me.ts | string | project identifier | true | false | rejected | true | false | true | false | untrusted project claim verified by server |
| date | src/services/checkinSubmission.ts; functions/src/routes/me.ts | YYYY-MM-DD string | calendar date | true | false | server ignores client date and derives local date | true | false | true | false | operational date |
| createdAt | functions/src/routes/me.ts; src/types/checkin.ts | server timestamp | timestamp | true | false | server generated | false | true | true | false | sensitive operational timestamp |
| consentRecord | functions/src/serviceConsent.ts; functions/src/routes/me.ts | server-verified document | accepted v1 and timestamp checks | true | false | submission rejected | false | true | true | false | consent assertion; never inferred from payload |
| metrics.readiness | functions/src/scienceEngine.ts | number | legacy derived | true | false | server computed | false | true | true | true | legacy informational composite; canonical migration forbidden |
| metrics.sceneRisk | functions/src/scienceEngine.ts | number | legacy derived | true | false | server computed | false | true | true | true | legacy informational composite; canonical migration forbidden |
| metrics.sceneStrain | functions/src/scienceEngine.ts | number | legacy derived | true | false | server computed | false | true | true | true | legacy informational composite; canonical migration forbidden |
| metrics.actionLevel | functions/src/scienceEngine.ts | string | legacy derived enum | true | false | server computed | false | true | true | true | legacy informational classification; canonical migration forbidden |
| metrics.status | functions/src/scienceEngine.ts | string | legacy derived enum | true | false | server computed | false | true | true | true | legacy status; canonical migration forbidden |
| metrics.color | functions/src/scienceEngine.ts | string | legacy display color | true | false | server computed | false | true | true | true | legacy color band; canonical migration forbidden |
