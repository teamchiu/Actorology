# Retention Implementation Scope

> Status: PILOT_READINESS_IMPLEMENTATION_AUTHORIZATION_REVIEW · APRIR-0.1-DRAFT · REVIEW ONLY
>
> PILOT READINESS IMPLEMENTATION AUTHORIZATION = NOT ACTIVE
> PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
> PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
> DEPLOYMENT AUTHORIZATION = NOT ACTIVE
> MIGRATION AUTHORIZATION = NOT ACTIVE
> CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE

## Policy and Source

| field | value |
| --- | --- |
| policy | PROJECT_ACTIVE_PERIOD_PLUS_90_DAYS |
| projectEndSource | candidate: productions/{productionId}.endedAt<br>type: server timestamp<br>currentState: NOT_PRESENT_IN_CURRENT_WRITE_PATH<br>writerCandidate: functions/src/routes/admin.ts::archiveProductionCandidate<br>authority: approved admin with recent authentication and audit event |
| expiryComputation | candidateFile: functions/src/pilotReadiness/retentionPolicy.ts<br>symbol: computeRetentionDeadline<br>formula: endedAt + 90 calendar days in UTC<br>clock: server time<br>missingEndedAt: INELIGIBLE_FAIL_CLOSED |
| implementationDecision | OPERATOR_REVIEWED_SCHEDULED_FUNCTION_CANDIDATE |

## Decision Rationale

Firestore TTL is non-transactional, typically delayed up to 24 hours, does not delete subcollections, and cannot alone express DELETE_OR_DEIDENTIFY choice, class exclusions, dry-run approval and per-run audit evidence

## Job Candidate

| field | value |
| --- | --- |
| filePath | functions/src/pilotReadiness/retentionJob.ts |
| symbol | pilotRetentionJob |
| generation | GEN2 onSchedule |
| defaultMode | DISABLED_DRY_RUN |
| selection | checkins where productionId matches ended project and server record date is before deadline |
| batching | bounded pages with resumable cursor |
| destructiveDefault | false |

## Disposition and Exclusions

| field | value |
| --- | --- |
| rawDailyCheck | DELETE_OR_DEIDENTIFY_REQUIRED |
| deidentifyCandidate | remove actor/user identifiers and free text; preserve only separately approved aggregate fields |
| deleteCandidate | Admin SDK batch delete after operator approval |
| choice | PRODUCT_OWNER_RECORD_CLASS_DECISION_REQUIRED |

- consent evidence
- security audit evidence
- legal/contract-required evidence
- de-identified aggregates/final report

## Operator Override

| field | value |
| --- | --- |
| source | pilot_operations/retention |
| fields | mode<br>approvedRunId<br>approvedUntil<br>pauseReason |
| default | DISABLED |
| automaticDestructiveOverride | false |
