# Synthetic Migration Scenarios

> DESIGN ONLY. WRITE EXECUTION NOT AUTHORIZED. MIGRATION NOT AUTHORIZED. BACKFILL NOT AUTHORIZED. DEPLOYMENT NOT AUTHORIZED. PRODUCTION DATA ACCESS NOT AUTHORIZED.

These are documentation/unit fixtures, not emulator, browser E2E or production checks. All identities and projects are synthetic abstractions; no personal records are present.

## Valid (23)

1. **standard-future-canonical-candidate** — standard future canonical candidate
2. **same-idempotency-retry** — same idempotency retry
3. **idempotency-conflict** — idempotency conflict is safely rejected
4. **authority-success** — all server authority gates pass
5. **consent-failure** — consent failure is safely rejected
6. **membership-failure** — membership failure is safely rejected
7. **semantic-mapping-blocked** — semantic mapping remains blocked
8. **ambiguous-missing** — ambiguous missingness is rejected
9. **fatigue-review-mapping** — fatigue requires manual review
10. **mental-tension-blocked** — mentalTension mapping is blocked
11. **scene-demand-blocked** — sceneDemand mapping is blocked
12. **focus-area-blocked** — focusArea remains blocked
13. **support-canonical-new-capture** — support is canonical new capture
14. **legacy-composite-deprecation** — legacy composite is not migrated
15. **canonical-success-legacy-success** — dual-write both success design row
16. **canonical-success-legacy-fail** — partial failure is explicit
17. **canonical-fail-legacy-success** — reverse partial failure is explicit
18. **both-fail** — both-write failure is explicit
19. **rollback-trigger** — rollback trigger requires operator
20. **version-mismatch** — version mismatch blocks
21. **privacy-event-redaction** — observability excludes PII
22. **different-actor-same-key** — same key across actors is independent
23. **different-project-same-key** — same key across projects is independent

## Invalid (20)

1. **migration-execution-enabled** — undefined; expected MIGRATION_EXECUTION_AUTHORIZED; rule migrationExecutionAuthorized must be false
2. **runtime-dual-write-enabled** — undefined; expected RUNTIME_DUAL_WRITE_AUTHORIZED; rule runtimeDualWriteAuthorized must be false
3. **canonical-write-enabled** — undefined; expected CANONICAL_WRITE_AUTHORIZED; rule canonicalWriteAuthorized must be false
4. **backfill-enabled** — undefined; expected BACKFILL_AUTHORIZED; rule backfillAuthorized must be false
5. **production-deployment-enabled** — undefined; expected PRODUCTION_DEPLOYMENT_AUTHORIZED; rule productionDeploymentAuthorized must be false
6. **automatic-mental-tension** — undefined; expected UNSAFE_FIELD_MAPPING; rule mentalTension cannot auto-map
7. **automatic-scene-demand** — undefined; expected UNSAFE_FIELD_MAPPING; rule sceneDemand cannot auto-map
8. **readiness-to-canonical** — undefined; expected LEGACY_COMPOSITE_MAPPING; rule legacy readiness has no canonical target
9. **null-missing-inference** — undefined; expected AMBIGUOUS_MISSINGNESS; rule null cannot infer missingCode
10. **empty-missing-inference** — undefined; expected AMBIGUOUS_MISSINGNESS; rule empty string cannot infer missingCode
11. **arbitrary-body-region** — undefined; expected BODY_REGION_DICTIONARY_UNAVAILABLE; rule arbitrary body region mapping forbidden
12. **client-actor-authority** — undefined; expected CLIENT_AUTHORITY_FORBIDDEN; rule client actorId is not authority
13. **client-consent-authority** — undefined; expected CLIENT_AUTHORITY_FORBIDDEN; rule client consent is not authority
14. **client-received-at-authority** — undefined; expected CLIENT_AUTHORITY_FORBIDDEN; rule client receivedAt is not authority
15. **support-no-from-absence** — undefined; expected SUPPORT_INFERENCE_FORBIDDEN; rule absence cannot imply NO
16. **automatic-state-transition** — undefined; expected AUTOMATIC_TRANSITION_FORBIDDEN; rule state transitions require approval
17. **rollback-without-operator** — undefined; expected ROLLBACK_OPERATOR_REQUIRED; rule rollback requires operator approval
18. **pii-observability** — undefined; expected PII_OBSERVABILITY_FORBIDDEN; rule PII is prohibited in events
19. **raw-questionnaire-telemetry** — undefined; expected PII_OBSERVABILITY_FORBIDDEN; rule raw answers are prohibited in telemetry
20. **implementation-allowlist-addition** — undefined; expected IMPLEMENTATION_ALLOWLIST_CHANGE_FORBIDDEN; rule production implementation allowlist must not change
