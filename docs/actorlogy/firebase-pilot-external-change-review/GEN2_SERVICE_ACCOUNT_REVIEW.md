# Gen2 Service Account Review

AFECR-001 / AFECR-0.1-DRAFT / parent APRIR-0.1-DRAFT

Status: **FIREBASE_PILOT_EXTERNAL_CHANGE_AUTHORIZATION_REVIEW**

Review date: 2026-09-01

> REVIEW ONLY. This document authorizes no Firebase/GCP access or mutation, IAM change, Hosted E2E, deployment, Production Write/Pilot, retention execution, or real token/data access.

| field | value |
| --- | --- |
| explicitServiceAccountConfigured | false |
| repositorySearch | No serviceAccount or setGlobalOptions service-account override in functions/src |
| expectedPrincipalTemplate | ${PROJECT_NUMBER}-compute@developer.gserviceaccount.com |
| actualPrincipal | UNRESOLVED_UNTIL_PROJECT_NUMBER_AND_DEPLOYED_FUNCTION_CONFIGURATION_ARE_AUTHORIZED_AND_VERIFIED |
| exactRoleCandidate | roles/firebaseappcheck.tokenVerifier |
| exactPermission | firebaseappcheck.appCheckTokens.verify |
| grantTarget | APPROVED_PILOT_PROJECT_ONLY_AND_EXACT_VERIFIED_GEN2_RUNTIME_PRINCIPAL_ONLY |
| validation | HOSTED-04 first consume succeeds; HOSTED-05 reports alreadyConsumed and is rejected; IAM-denied control returns 503 and zero write |
| rollback | pilot gate OFF, capture evidence, remove only the exact roles/firebaseappcheck.tokenVerifier binding from the exact approved principal |
| mutationNow | false |

Repository evidence establishes Gen2 and the absence of an explicit service-account override. It does not establish the actual deployed principal. The expected default template is conditional on the future approved project number and must be independently verified before any IAM grant.
