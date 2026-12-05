# Step 2M Limitations

AFECR-001 / AFECR-0.1-DRAFT / parent APRIR-0.1-DRAFT

Correction authority: HUMAN-APPROVAL-028 / baseline 14a1e5cb64e0c63b96214ddd14041920f5b82d7e

Status: **FIREBASE_PILOT_EXTERNAL_CHANGE_AUTHORIZATION_REVIEW**

Review date: 2026-09-02

> REVIEW ONLY. This document authorizes no Firebase/GCP access or mutation, IAM change, Hosted E2E, deployment, Production Write/Pilot, retention execution, or real token/data access.

Step 2M used Repository source, local Git history, lockfiles, read-only npm advisory output and official Firebase documentation. It did not access Firebase/GCP projects or Console, create or select a project, mutate IAM, run Hosted E2E, acquire real App Check tokens, deploy, configure monitoring/Scheduler, execute retention, access real data, or change Runtime/Rules/UI/tests/dependencies.

## Cloud-zero Evidence

| field | value |
| --- | --- |
| mode | REVIEW_ONLY |
| cloudAccessCount | 0 |
| projectCreateCount | 0 |
| projectMutationCount | 0 |
| iamMutationCount | 0 |
| hostedNetworkExecutionCount | 0 |
| deploymentCount | 0 |
| realTokenCount | 0 |
| realDataRecordCount | 0 |
| retentionDeletionCount | 0 |
| externalAlertDeliveryCount | 0 |

## Isolation

| field | value |
| --- | --- |
| correctionBaselineRuntimeDiff | 0 |
| correctionBaselineRulesDiff | 0 |
| correctionBaselineUiDiff | 0 |
| correctionBaselineFirebaseConfigDiff | 0 |
| correctionBaselineDependencyDiff | 0 |
| runtimeDiff | 0 |
| functionsSourceDiff | 0 |
| uiDiff | 0 |
| rulesDiff | 0 |
| firebaseConfigDiff | 0 |
| existingTestsDiff | 0 |
| dependencyVersionDiff | 0 |
| step2LRuntimeDiff | 0 |
| aprrDiff | 0 |
| aprirDiff | 0 |
| canonicalFrozenStackDiff | 0 |
| productionAllowlistDiff | 0 |

## Historical Validators

| validator | result | detail |
| --- | --- | --- |
| pilot-readiness-implementation-validate | NOT_APPLICABLE_ON_STEP_2M_BRANCH | branch mismatch and later Step 2L acceptance/Step 2M review files outside its historical implementation scope |
| pilot-readiness-acceptance-audit-validate / verify | NOT_APPLICABLE_ON_STEP_2M_BRANCH | expects the frozen Step 2L audit branch and rejects later authorized Step 2M review files |
| pilot-readiness-impl-review-validate | NOT_APPLICABLE_AFTER_AUTHORIZED_STEP_2L_IMPLEMENTATION | Step 2K review-only validator rejects approved Step 2L runtime/UI changes |
| pilot-readiness-review-validate | NOT_APPLICABLE_AFTER_AUTHORIZED_STEP_2L_IMPLEMENTATION | Step 2J review-only validator rejects approved Step 2L runtime/UI/package/test changes |
| preproduction-hardening-implementation-validate | NOT_APPLICABLE_AFTER_AUTHORIZED_STEP_2L_IMPLEMENTATION | Step 2I scope validator rejects later approved Step 2L files |
| preprod-implementation-review-validate / preproduction-hardening-validate | NOT_APPLICABLE_AFTER_AUTHORIZED_STEP_2L_IMPLEMENTATION | historical frozen pins and source tokens predate authorized Step 2I/2L changes |
| emulator-canonical-write-scope-check / write-path-review-validate | NOT_APPLICABLE_AFTER_AUTHORIZED_STEP_2L_IMPLEMENTATION | Step 2F/2E exact historical surfaces reject later authorized hardening and Pilot-readiness implementation |

Historical validators were not weakened or edited. Current canonical frozen-contract validators passed, and the independent Step 2M isolation validator passed.

## Official References

- WEB_LIMITED_USE_TOKEN: https://firebase.google.com/docs/app-check/web/custom-resource (verified 2026-09-01)
- BACKEND_CONSUMPTION: https://firebase.google.com/docs/app-check/custom-resource-backend (verified 2026-09-01)
- GEN2_DEFAULT_SERVICE_ACCOUNT: https://firebase.google.com/docs/functions/manage-functions#service_accounts (verified 2026-09-01)
- APP_CHECK_TOKEN_VERIFIER_ROLE: https://firebase.google.com/docs/projects/iam/roles-predefined-product#firebase_app_check_roles (verified 2026-09-01)
- APP_CHECK_METRICS_BOUNDARY: https://firebase.google.com/docs/app-check/monitor-metrics (verified 2026-09-01)
